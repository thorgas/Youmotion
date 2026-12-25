# Headless agent CLI feasibility

## Current state

The app cannot currently be launched as a general-purpose CLI. It is an Expo / React Native application whose entry point is `entry.tsx`; parts of its infrastructure depend on React Native and native Android APIs. There is no `@effect/cli` dependency or CLI entry point in `package.json`.

There are already terminal commands for tests, but these are not an agent-facing application CLI:

- `pnpm test` and the feature/domain Jest tests exercise code in the host test runtime.
- `pnpm test:harness:android` starts React Native Harness, Metro, and an Android device/emulator. It launches the development client and tests the UI; it is not headless and requires an Android runtime.
- `pnpm test:e2e` drives the app through device flows.

`effect` is installed (`3.21.4` range), but the separate Effect CLI package is not. A Node CLI importing the current app entry point would not remove React Native/native dependencies or reproduce Android behavior.

## Recommended boundary

Treat a CLI as a separate test adapter over shared application use cases, not as another entry point into the UI or as a substitute Android runtime:

1. Keep domain rules and application use cases independent of React Native, Expo, navigation, and UI. Express external boundaries as typed service interfaces; use injected in-memory adapters for deterministic agent scenarios.
2. Add a host-only command package using `@effect/cli` and the Node platform when the first concrete scenario and package-lock update are ready. Keep that package outside the mobile runtime graph. Commands should call the same application use cases as the app and emit stable JSON or text results.
3. Keep Android-specific behavior, native storage, migrations, permissions, notifications, and rendering under React Native Harness / device tests. A host CLI can request an Android harness scenario, but cannot claim to execute Android code headlessly.
4. Do not have the CLI import `src/app`, UI components, app bootstrap, or infrastructure modules that instantiate native APIs. Share domain/application modules through direct imports and validate their runtime compatibility before use.

This path supports the Reflex-style objective: agents can drive small, deterministic, observable use cases without a UI, while a device harness remains the consumer-boundary check for Android behavior.

## Initial command/test matrix

| Scenario | Host CLI / isolated test | Android Harness |
| --- | --- | --- |
| Pure rules and validation | Run with explicit inputs; assert result and typed failures | Not required unless native consumer behavior differs |
| Use case with persistence | Inject in-memory success/failure adapters; assert outputs and effects | Verify actual native persistence, migration, and recovery paths |
| Native-only input or permission | Model adapter success/failure at the host boundary | Exercise both granted/denied or available/unavailable states on device |
| Startup before hydration completes | Assert documented loading/fallback result and eventual hydrated result | Verify the actual screen and actor behavior before/after hydration |
| Android integration or UI interaction | Not covered by the CLI | Run the existing Android Harness/device flow |

## Implementation readiness

Before adding the CLI, select one bounded end-to-end use case and its observable contract, then extract only the platform-independent application path needed for it. Add `@effect/cli` through pnpm so the lockfile is updated together with `package.json`; choose the Node platform adapter explicitly. Add command tests for successful input, invalid input, typed application failure, and deterministic output. Keep Android Harness coverage for every behavior that crosses into native services.
