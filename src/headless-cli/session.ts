import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';

import assert from '@/assert';
import { APP_LOCALES } from '@/constants';
import {
  analyticsObservations,
  emotionFrequencies,
  primaryAnalyticsInsights,
  type AnalyticsObservation,
  type EmotionFrequency,
  type PrimaryAnalyticsInsight,
} from '@/features/analytics/domain/check-in-analytics';
import type { BeliefStatement } from '@/features/beliefs/domain/belief-statement';
import {
  CheckInId,
  CheckInSchema,
  checkInTimestampFromDate,
  type CheckIn,
  type EmotionId,
  type EmotionSelection,
} from '@/features/check-in/domain/check-in';
import { emotions, selectionForCheckIn } from '@/features/check-in/domain/emotion';
import {
  currentDataArchive,
  DATA_ARCHIVE_VERSION,
  DataArchiveFromJson,
  DataArchiveSchema,
  dataArchiveSummary,
  DataArchiveTimestamp,
  type DataArchive,
} from '@/features/data-safety/domain/data-archive';
import { AppSettingsSchema, type AppSettings } from '@/features/settings/domain/app-settings';

export type RecordHeadlessCheckInInput = Readonly<{
  emotionId: EmotionId;
  intensity: number;
  note?: string;
  occurredAt?: string;
}>;

export type HeadlessAnalyticsSnapshot = Readonly<{
  totalCheckIns: number;
  frequencies: ReadonlyArray<EmotionFrequency>;
  observations: ReadonlyArray<AnalyticsObservation>;
  primaryInsights: ReadonlyArray<PrimaryAnalyticsInsight>;
}>;

export type HeadlessSessionSnapshot = Readonly<{
  checkIns: ReadonlyArray<CheckIn>;
  beliefStatements: ReadonlyArray<BeliefStatement>;
  settings: AppSettings;
}>;

export type HeadlessSessionError = Readonly<{
  _tag: 'HeadlessSessionValidationError';
  message: string;
}>;

export type HeadlessSession = Readonly<{
  snapshot: () => HeadlessSessionSnapshot;
  recordCheckIn: (
    input: RecordHeadlessCheckInInput,
  ) => Effect.Effect<Readonly<{ checkIn: CheckIn; selection: EmotionSelection }>, HeadlessSessionError>;
  analyze: () => HeadlessAnalyticsSnapshot;
  exportArchive: () => DataArchive;
  importArchiveJson: (
    rawJson: string,
  ) => Effect.Effect<ReturnType<typeof dataArchiveSummary>, HeadlessSessionError>;
  updateSettings: (
    next: AppSettings,
  ) => Effect.Effect<AppSettings, HeadlessSessionError>;
}>;

const DEFAULT_SETTINGS: AppSettings = AppSettingsSchema.make({
  locale: APP_LOCALES.ENGLISH,
  emotionLabelMode: 'both',
  onboardingCompleted: true,
});

const validationError = (message: string): HeadlessSessionError => {
  assert(message.length > 0, 'Validation error message must be non-empty.');
  const error: HeadlessSessionError = { _tag: 'HeadlessSessionValidationError', message };
  assert(error._tag === 'HeadlessSessionValidationError', 'Error tag must match schema.');
  return error;
};

const buildAnalyticsSnapshot = (checkIns: ReadonlyArray<CheckIn>): HeadlessAnalyticsSnapshot => {
  const frequencies = emotionFrequencies(checkIns);
  const observations = analyticsObservations(checkIns);
  const primaryInsights = primaryAnalyticsInsights(checkIns);
  assert(frequencies.length === emotions.length, 'Frequencies must cover all catalog emotions.');
  assert(observations.length <= 3, 'Visible observations cannot exceed three.');
  return {
    totalCheckIns: checkIns.length,
    frequencies,
    observations,
    primaryInsights,
  };
};

const decodeCheckInEffect = (
  input: Readonly<{ request: RecordHeadlessCheckInInput; sequence: number; now: () => Date }>,
) => {
  assert(input.sequence > 0, 'Sequence must be positive.');
  const createdAt = checkInTimestampFromDate(input.now());
  const occurredAt = input.request.occurredAt === undefined
    ? createdAt
    : checkInTimestampFromDate(new Date(input.request.occurredAt));
  const decoded = Schema.decodeUnknown(CheckInSchema)({
    id: CheckInId.make(`headless-checkin-${String(input.sequence)}`),
    createdAt,
    occurredAt,
    emotionId: input.request.emotionId,
    intensity: input.request.intensity,
    note: input.request.note ?? '',
  }).pipe(Effect.mapError(() => validationError('Invalid check-in input.')));
  assert(Effect.isEffect(decoded), 'Check-in decode must return an Effect.');
  return decoded;
};

export const createHeadlessSession = (
  now: () => Date = () => new Date(),
): HeadlessSession => {
  assert(typeof now === 'function', 'Clock factory must be a function.');
  let sequence = 0;
  let checkIns: ReadonlyArray<CheckIn> = [];
  let beliefStatements: ReadonlyArray<BeliefStatement> = [];
  let settings: AppSettings = DEFAULT_SETTINGS;

  const session: HeadlessSession = {
    snapshot: () => ({ checkIns, beliefStatements, settings }),
    recordCheckIn: (input) => decodeCheckInEffect({ request: input, sequence: sequence + 1, now }).pipe(
      Effect.map((checkIn) => {
        assert(checkIn.id.length > 0, 'Check-in ID must be non-empty.');
        const selection = selectionForCheckIn(checkIn);
        sequence += 1;
        checkIns = [...checkIns, checkIn];
        assert(selection.emotionId === checkIn.emotionId, 'Selection must match decoded check-in.');
        return { checkIn, selection };
      }),
    ),
    analyze: () => buildAnalyticsSnapshot(checkIns),
    exportArchive: () => DataArchiveSchema.make({
      version: DATA_ARCHIVE_VERSION,
      exportedAt: DataArchiveTimestamp.make(now().toISOString()),
      checkIns: [...checkIns],
      beliefStatements: [...beliefStatements],
      settings,
    }),
    importArchiveJson: (rawJson) => Schema.decodeUnknown(DataArchiveFromJson)(rawJson).pipe(
      Effect.mapError(() => validationError('Invalid data archive JSON.')),
      Effect.map((persisted) => {
        assert(rawJson.length > 0, 'Archive JSON must not be empty.');
        const migrated = currentDataArchive(persisted);
        checkIns = [...migrated.checkIns];
        beliefStatements = [...migrated.beliefStatements];
        settings = migrated.settings;
        const summary = dataArchiveSummary(migrated);
        assert(summary.checkInCount === checkIns.length, 'Summary count must match imported check-ins.');
        return summary;
      }),
    ),
    updateSettings: (next) => Schema.decodeUnknown(AppSettingsSchema)(next).pipe(
      Effect.mapError(() => validationError('Invalid app settings payload.')),
      Effect.map((decoded) => {
        assert(typeof decoded.onboardingCompleted === 'boolean', 'Onboarding flag must be boolean.');
        settings = decoded;
        assert(settings.locale === decoded.locale, 'Settings locale must match decoded value.');
        return decoded;
      }),
    ),
  };
  assert(typeof session.recordCheckIn === 'function', 'Headless session must expose recordCheckIn.');
  return session;
};
