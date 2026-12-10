import { EMOTION_IDS } from '@/constants';
import { emotions } from '@/features/check-in/domain/emotion';
import { HEADLESS_ARCHITECTURE_REPORT } from '@/headless-cli/architecture-report';
import { runHeadlessCli } from '@/headless-cli/cli';
import { HEADLESS_CLI_COMMANDS } from '@/headless-cli/commands';
import { createHeadlessSession } from '@/headless-cli/session';

const FIXED_CLOCK = () => new Date('2026-12-07T08:00:00.000Z');

describe('headless CLI (Reflex-style UI-free domain harness)', () => {
  it('reports architecture readiness and planned Effect CLI integration path', () => {
    const result = runHeadlessCli({ argv: ['architecture'] });
    expect(result).toEqual({
      ok: true,
      command: 'architecture',
      data: HEADLESS_ARCHITECTURE_REPORT,
    });
    expect(HEADLESS_ARCHITECTURE_REPORT.reflexReadiness).toBe('high');
    expect(HEADLESS_ARCHITECTURE_REPORT.effectCliPlan.length).toBeGreaterThanOrEqual(3);
  });

  it('lists supported commands and emotion catalog without React Native runtime', () => {
    expect(runHeadlessCli({ argv: ['help'] })).toEqual({
      ok: true,
      command: 'help',
      data: { commands: HEADLESS_CLI_COMMANDS },
    });
    expect(runHeadlessCli({ argv: ['emotions'] })).toEqual({
      ok: true,
      command: 'emotions',
      data: emotions,
    });
  });

  it('executes a full check-in, analytics, export, and import journey across headless sessions', () => {
    const session = createHeadlessSession(FIXED_CLOCK);

    expect(
      runHeadlessCli({
        argv: ['check-in', '--emotion', EMOTION_IDS.JOY, '--intensity', '0.8', '--note', 'Morning walk'],
        session,
      }).ok,
    ).toBe(true);
    expect(
      runHeadlessCli({
        argv: ['check-in', '--emotion', EMOTION_IDS.JOY, '--intensity', '0.6', '--note', 'Deep focus'],
        session,
      }).ok,
    ).toBe(true);
    expect(
      runHeadlessCli({
        argv: ['check-in', '--emotion', EMOTION_IDS.SADNESS, '--intensity', '0.4'],
        session,
      }).ok,
    ).toBe(true);

    expect(runHeadlessCli({ argv: ['list'], session })).toMatchObject({
      ok: true,
      command: 'list',
    });
    expect(session.snapshot().checkIns).toHaveLength(3);

    const analyzed = runHeadlessCli({ argv: ['analyze'], session });
    expect(analyzed).toMatchObject({
      ok: true,
      command: 'analyze',
      data: { totalCheckIns: 3 },
    });

    const exported = runHeadlessCli({ argv: ['export'], session });
    expect(exported.ok).toBe(true);
    const archiveJson = JSON.stringify(exported.ok ? exported.data : null);

    const restoredSession = createHeadlessSession(FIXED_CLOCK);
    expect(
      runHeadlessCli({ argv: ['import', '--json', archiveJson], session: restoredSession }),
    ).toMatchObject({
      ok: true,
      command: 'import',
      data: { checkInCount: 3, beliefStatementCount: 0 },
    });

    expect(runHeadlessCli({ argv: ['analyze'], session: restoredSession })).toEqual(analyzed);
  });

  it('fails closed on invalid commands, unknown emotions, out-of-range intensity, and malformed archives', () => {
    const session = createHeadlessSession(FIXED_CLOCK);

    expect(runHeadlessCli({ argv: ['unknown-command'], session }).ok).toBe(false);
    expect(
      runHeadlessCli({ argv: ['check-in', '--emotion', 'invalid', '--intensity', '0.5'], session }).ok,
    ).toBe(false);
    expect(
      runHeadlessCli({ argv: ['check-in', '--emotion', EMOTION_IDS.JOY, '--intensity', '2.5'], session }).ok,
    ).toBe(false);
    expect(
      runHeadlessCli({ argv: ['import', '--json', '{"version":999}'], session }).ok,
    ).toBe(false);
  });
});
