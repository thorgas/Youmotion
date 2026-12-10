import * as Effect from 'effect/Effect';

import assert from '@/assert';

import { executeHeadlessCommand, type HeadlessCliResult } from './commands';
import { createHeadlessSession, type HeadlessSession } from './session';

export type RunHeadlessCliInput = Readonly<{
  argv: ReadonlyArray<string>;
  session?: HeadlessSession;
}>;

export const runHeadlessCli = (input: RunHeadlessCliInput): HeadlessCliResult => {
  assert(Array.isArray(input.argv), 'CLI argv must be an array.');
  const session = input.session ?? createHeadlessSession();
  const result = Effect.runSync(executeHeadlessCommand({ argv: input.argv, session }));
  assert(typeof result.ok === 'boolean', 'CLI execution must produce a typed result.');
  return result;
};
