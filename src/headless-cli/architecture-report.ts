export type HeadlessLayerStatus = 'ready' | 'adapter-needed';

export type HeadlessLayerAudit = Readonly<{
  layer: string;
  status: HeadlessLayerStatus;
  modules: ReadonlyArray<string>;
  notes: string;
}>;

export type HeadlessArchitectureReport = Readonly<{
  summary: string;
  reflexReadiness: 'high';
  effectCliPlan: ReadonlyArray<string>;
  layers: ReadonlyArray<HeadlessLayerAudit>;
}>;

export const HEADLESS_ARCHITECTURE_REPORT: HeadlessArchitectureReport = {
  summary:
    'Youmotion separates pure Effect Schema domain logic and XState stores from React Native UI, enabling Shopify Reflex-style headless agent testing today with thin in-memory infrastructure adapters.',
  reflexReadiness: 'high',
  effectCliPlan: [
    'Keep domain and command handlers in src/headless-cli/commands.ts returning Effect values and Schema-validated payloads.',
    'Bind each HeadlessCommandName to @effect/cli Command.make once @effect/cli is added to dependencies.',
    'Replace in-memory session storage with Effect Context.Tag ports shared by native SurrealDB/AsyncStorage and Node CLI layers.',
  ],
  layers: [
    {
      layer: 'domain',
      status: 'ready',
      modules: [
        'src/features/check-in/domain/check-in.ts',
        'src/features/check-in/domain/emotion.ts',
        'src/features/analytics/domain/check-in-analytics.ts',
        'src/features/data-safety/domain/data-archive.ts',
        'src/features/settings/domain/app-settings.ts',
      ],
      notes: 'Pure Effect Schema and TypeScript functions with zero React Native or Expo runtime imports.',
    },
    {
      layer: 'application-state',
      status: 'ready',
      modules: [
        'src/app-stores.ts',
        'src/navigation/app-navigation.machine.ts',
      ],
      notes: 'XState machines and @xstate/store models execute headlessly in Node when given pure dependencies.',
    },
    {
      layer: 'infrastructure-adapters',
      status: 'adapter-needed',
      modules: [
        'src/infrastructure/database/surrealdb.database.ts',
        'src/features/settings/infrastructure/app-settings.repository.ts',
        'src/features/reminders/infrastructure/local-reminder.scheduler.ts',
      ],
      notes: 'Native SurrealDB, AsyncStorage, and Expo notification/filesystem adapters require Node or in-memory ports for headless runs.',
    },
    {
      layer: 'presentation-ui',
      status: 'adapter-needed',
      modules: [
        'src/app/',
        'src/features/*/ui/',
      ],
      notes: 'React Native and Expo Router screens remain strictly outside the headless CLI entrypoint.',
    },
  ],
};
