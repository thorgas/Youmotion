import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';

import assert from '@/assert';
import { EmotionId } from '@/features/check-in/domain/check-in';
import { emotions } from '@/features/check-in/domain/emotion';

import { HEADLESS_ARCHITECTURE_REPORT } from './architecture-report';
import type { HeadlessSession, HeadlessSessionError } from './session';

export type HeadlessCommandName =
  | 'help'
  | 'architecture'
  | 'emotions'
  | 'check-in'
  | 'list'
  | 'analyze'
  | 'export'
  | 'import';

export const HEADLESS_CLI_COMMANDS: ReadonlyArray<HeadlessCommandName> = [
  'help',
  'architecture',
  'emotions',
  'check-in',
  'list',
  'analyze',
  'export',
  'import',
];

export type HeadlessCliSuccess = Readonly<{
  ok: true;
  command: HeadlessCommandName;
  data: unknown;
}>;

export type HeadlessCliFailure = Readonly<{
  ok: false;
  error: Readonly<{ _tag: 'HeadlessCliUsageError' | HeadlessSessionError['_tag']; message: string }>;
}>;

export type HeadlessCliResult = HeadlessCliSuccess | HeadlessCliFailure;

export type ExecuteHeadlessCommandInput = Readonly<{
  argv: ReadonlyArray<string>;
  session: HeadlessSession;
}>;

const usageError = (message: string): HeadlessCliFailure => {
  assert(message.length > 0, 'Usage error message must be non-empty.');
  const result: HeadlessCliFailure = {
    ok: false,
    error: { _tag: 'HeadlessCliUsageError', message },
  };
  assert(!result.ok, 'Usage error must mark ok false.');
  return result;
};

const readFlag = (
  input: Readonly<{ args: ReadonlyArray<string>; name: string }>,
): string | undefined => {
  assert(input.name.startsWith('--'), 'CLI flags must start with --.');
  const index = input.args.indexOf(input.name);
  const value = index >= 0 && index + 1 < input.args.length ? input.args[index + 1] : undefined;
  assert(value === undefined || typeof value === 'string', 'Flag value must be string or undefined.');
  return value;
};

const succeed = (
  input: Readonly<{ command: HeadlessCommandName; data: unknown }>,
): Effect.Effect<HeadlessCliResult> => {
  assert(HEADLESS_CLI_COMMANDS.includes(input.command), 'Command must be a declared headless command.');
  const effect = Effect.succeed<HeadlessCliResult>({ ok: true, command: input.command, data: input.data });
  assert(Effect.isEffect(effect), 'Result must be an Effect.');
  return effect;
};

const runCheckInCommand = (
  input: Readonly<{ args: ReadonlyArray<string>; session: HeadlessSession }>,
): Effect.Effect<HeadlessCliResult> => {
  assert(Array.isArray(input.args), 'Check-in args must be an array.');
  const rawEmotion = readFlag({ args: input.args, name: '--emotion' });
  const rawIntensity = readFlag({ args: input.args, name: '--intensity' });
  const note = readFlag({ args: input.args, name: '--note' });
  const occurredAt = readFlag({ args: input.args, name: '--occurred-at' });
  if (!Schema.is(EmotionId)(rawEmotion)) {
    const invalid = Effect.succeed<HeadlessCliResult>(usageError('Missing or invalid --emotion flag.'));
    assert(Effect.isEffect(invalid), 'Invalid emotion result must be an Effect.');
    return invalid;
  }
  const intensity = Number(rawIntensity);
  if (!Number.isFinite(intensity)) {
    const invalid = Effect.succeed<HeadlessCliResult>(usageError('Missing or invalid --intensity flag.'));
    assert(Effect.isEffect(invalid), 'Invalid intensity result must be an Effect.');
    return invalid;
  }
  const recorded = input.session.recordCheckIn({
    emotionId: rawEmotion,
    intensity,
    ...(note === undefined ? {} : { note }),
    ...(occurredAt === undefined ? {} : { occurredAt }),
  }).pipe(
    Effect.match({
      onFailure: (error): HeadlessCliResult => ({ ok: false, error }),
      onSuccess: (data): HeadlessCliResult => ({ ok: true, command: 'check-in', data }),
    }),
  );
  assert(Effect.isEffect(recorded), 'Check-in command must return an Effect.');
  return recorded;
};

const runImportCommand = (
  input: Readonly<{ args: ReadonlyArray<string>; session: HeadlessSession }>,
): Effect.Effect<HeadlessCliResult> => {
  assert(Array.isArray(input.args), 'Import args must be an array.');
  const rawJson = readFlag({ args: input.args, name: '--json' });
  if (rawJson === undefined || rawJson.length === 0) {
    const invalid = Effect.succeed<HeadlessCliResult>(usageError('Missing --json archive payload.'));
    assert(Effect.isEffect(invalid), 'Missing JSON result must be an Effect.');
    return invalid;
  }
  const imported = input.session.importArchiveJson(rawJson).pipe(
    Effect.match({
      onFailure: (error): HeadlessCliResult => ({ ok: false, error }),
      onSuccess: (data): HeadlessCliResult => ({ ok: true, command: 'import', data }),
    }),
  );
  assert(Effect.isEffect(imported), 'Import command must return an Effect.');
  return imported;
};

export const executeHeadlessCommand = (
  input: ExecuteHeadlessCommandInput,
): Effect.Effect<HeadlessCliResult> => {
  assert(input.argv.length >= 0, 'Command argv must have non-negative length.');
  assert(typeof input.session.analyze === 'function', 'Session must provide analyze.');
  const command = input.argv[0] ?? 'help';
  const rest = input.argv.slice(1);
  if (command === 'help' || command === '--help' || command === '-h') {
    return succeed({ command: 'help', data: { commands: HEADLESS_CLI_COMMANDS } });
  }
  if (command === 'architecture') {
    return succeed({ command: 'architecture', data: HEADLESS_ARCHITECTURE_REPORT });
  }
  if (command === 'emotions') {
    return succeed({ command: 'emotions', data: emotions });
  }
  if (command === 'check-in') {
    return runCheckInCommand({ args: rest, session: input.session });
  }
  if (command === 'list') {
    return succeed({ command: 'list', data: input.session.snapshot().checkIns });
  }
  if (command === 'analyze') {
    return succeed({ command: 'analyze', data: input.session.analyze() });
  }
  if (command === 'export') {
    return succeed({ command: 'export', data: input.session.exportArchive() });
  }
  if (command === 'import') {
    return runImportCommand({ args: rest, session: input.session });
  }
  const unknown = Effect.succeed<HeadlessCliResult>(usageError(`Unknown headless CLI command: ${command}`));
  assert(Effect.isEffect(unknown), 'Unknown command result must be an Effect.');
  return unknown;
};
