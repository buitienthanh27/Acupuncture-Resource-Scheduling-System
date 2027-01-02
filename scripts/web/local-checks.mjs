// G5 runner and handoff use the same ordered plan. Each process gets a fresh test fixture.
const script = (name, ...flags) => ['--env-file=.env', 'scripts/' + name + '.mjs', ...flags]
const clinical = (...flags) => script('oc07-clinical-smoke', ...flags)

export function localChecks(npm) {
  const run = (task) => [npm, 'run', task]
  return [
    ['lint', run('lint')],
    ['typecheck', run('typecheck')],
    ['test', run('test')],
    ['web-build', run('web:build')],
    [
      'candidate-check',
      [
        '--env-file=.env',
        '--test',
        'scripts/web/check-candidate.mjs',
        'scripts/web/check-uat.mjs',
        'scripts/web/check-delivery.mjs',
        'scripts/web/check-onedrive.mjs'
      ]
    ],
    ['test-pg', run('test:pg')],
    ['schema-check', script('oc07-schema-check')],
    ['journey', script('oc07-journey')],
    ['combined-discharge', clinical('--combined-discharge')],
    ['record-recheck', clinical('--record-recheck')],
    ['paper-closure', clinical('--paper-closure')],
    ['shared-exit', clinical('--shared-exit')],
    ['web-access', script('web-access-smoke')],
    ['report-stations', script('oc07-team-smoke', '--overview')],
    ['upgrade-stations', script('oc07-station-smoke', '--upgrade', '--renew', '--disconnect', '--management')],
    ['station-rights', script('oc07-station-smoke', '--rights')],
    ['review-race', clinical('--category-review', '--split-review', '--review-race')],
    ['one-bed', script('oc07-team-smoke', '--one-bed')],
    ['book-switch', clinical('--book-draft', '--switch-drafts')],
    ['readiness-mouse', clinical('--workspace-readiness')],
    ['readiness-touch', clinical('--workspace-readiness', '--touch-dispatch')],
    ['verify-order', clinical('--verify-order')],
    ['record-check', clinical('--record-check')],
    ['period-review', clinical('--record-recheck', '--midnight', '--period-review')],
    ['summary', clinical('--summary')],
    ['three-periods', script('oc07-shared-calendar', '--three-periods')],
    ['legacy-entry', clinical('--record-recheck', '--legacy-entry')],
    ['legacy-midnight', clinical('--record-recheck', '--legacy-entry', '--midnight')]
  ]
}
