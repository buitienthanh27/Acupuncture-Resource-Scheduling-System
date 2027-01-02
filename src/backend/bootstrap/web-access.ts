import { readFile } from 'node:fs/promises'
import { webBackground } from './web-background.js'
import { authenticated, InitializeOwner, Login, Logout } from '../application/use-cases/identity/accounts.js'
import { TransactionSecurity } from '../application/use-cases/identity/security.js'
import { PgClinicalReader } from '../infrastructure/repositories/clinical/scheduling.js'
import { catalogUseCases } from './resources.js'
import { ChangeCondition, ReadConditions } from '../application/use-cases/resources/conditions.js'
import { PgConditions } from '../infrastructure/repositories/resources/pg-conditions.js'
import { resolve } from 'node:path'
import { stationWeb } from '../presentation/routers/station-web.js'
import { PgWebAdmin } from '../infrastructure/repositories/identity/web-admin.js'
import {
  ReadDirectory,
  SaveWebAccount,
  ActiveSessions,
  WorkflowSettings
} from '../application/use-cases/identity/web-admin.js'
import { webAdminRouter } from '../presentation/routers/web-admin.js'
import { PgOrderDrafts } from '../infrastructure/repositories/clinical/order-drafts.js'
import { PgSettings } from '../infrastructure/repositories/resources/web-settings.js'
import { webPeriods, type WebPeriodPolicy } from './web-periods.js'
import { webPatientImages, type WebImagePolicy } from './web-patient-images.js'
import { webHistory } from './web-history.js'
import { webLegacyEntry, type LegacyFieldPolicy } from './web-legacy-entry.js'
import { ListTemplates, ManageTemplate } from '../application/use-cases/identity/templates.js'
import { PgTemplates } from '../infrastructure/repositories/identity/templates.js'
import { templateRouter } from '../presentation/routers/templates.js'
import type { LoopbackPortal } from '../presentation/routers/browser.js'
import { BrowserTokens } from '../application/use-cases/identity/browser.js'
import { PgTokens } from '../infrastructure/repositories/identity/browser.js'
import { jwtCodec } from '../infrastructure/security/jwt.js'
import { randomUUID } from 'node:crypto'
import { clinicalFlow } from './clinical-flow.js'
import type { MeasurementActor, MeasurementCommand } from '../application/contracts/worklist.js'
import { ConfirmVisitMeasurement } from '../application/use-cases/patients/measure-visit.js'
import { PgMeasurement } from '../infrastructure/repositories/clinical/measurement.js'
import { PgRecipients } from '../infrastructure/repositories/identity/recipients.js'
import { PgReferrals } from '../infrastructure/repositories/clinical/referrals.js'
import { RecordDeskHandover } from '../application/use-cases/identity/record-desk-handover.js'
import { ChangeReferral, ReadReferralTargets } from '../application/use-cases/patients/referrals.js'
import type { ReferralActor, ReferralInput } from '../application/contracts/referrals.js'
import type { ReferralDependencies } from '../application/ports/clinical/referrals.js'
import { PgWorklist } from '../infrastructure/repositories/clinical/worklist.js'
import { ReadWorklist } from '../application/use-cases/patients/worklist.js'
import express from 'express'
import { webEndpoint, type WebEndpoint } from '../config/web.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import { PgIdentityScope, type Binding } from '../infrastructure/repositories/identity/identity.js'
import { webManagement } from './web-management.js'
import { PgWorkstationScope } from '../infrastructure/repositories/identity/workstations.js'
import { PgSystemAudit } from '../infrastructure/repositories/identity/system-audit.js'
import { PgCatalogScope } from '../infrastructure/repositories/resources/pg-catalog.js'
import type { ShiftDependencies } from '../application/ports/resources.js'
import { ReadWorkingTime, AdjustWorkingTime } from '../application/use-cases/resources/working-time.js'
import { PgWorkingTime } from '../infrastructure/repositories/resources/working-time.js'
import { secrets } from '../infrastructure/security/argon.js'
import type { WebDependencies } from '../application/ports/workstations.js'
import {
  CheckWorkstation,
  RegisterWorkstation,
  RevokeWorkstation
} from '../application/use-cases/identity/workstations.js'
import {
  ChangeWebPosition,
  WebLogin,
  WebLogout,
  WithWebSession
} from '../application/use-cases/identity/web-sessions.js'
import { BoardEvents } from '../presentation/routers/board-events.js'
import { webAccessRouter } from '../presentation/routers/web-access.js'
import { recordDelivery } from './record-delivery.js'

export function composeWebAccess(
  uow: PgUnitOfWork,
  endpoint: WebEndpoint,
  limits: { failureLimit: number; cooldownMs: number; attemptsPerMinute: number },
  local?: LoopbackPortal,
  legacyPolicy?: LegacyFieldPolicy,
  periodPolicy?: WebPeriodPolicy,
  imagePolicy?: WebImagePolicy
) {
  // OC-07 5.14A. Only the loopback rehearsal may install the synthetic image policy.
  if (imagePolicy && !local) throw new Error('IDENTITY_IMAGES_DISABLED')
  const host = webEndpoint(endpoint)
  if (
    host.kind !== 'HOST' ||
    ![limits.failureLimit, limits.cooldownMs, limits.attemptsPerMinute].every((v) => Number.isSafeInteger(v) && v > 0)
  )
    throw new Error('Invalid web configuration')
  const resources = new PgCatalogScope(uow.resolve)
  // Only the external listener calls this, never login, a browser refresh or an admin CLI.
  async function checkHost(epoch: string, phase: 'inspect' | 'activate') {
    const activate = phase === 'activate'
    await uow.run(async (tx) => {
      const repo = resources.forTransaction(tx)
      const state = await repo.operations(activate)
      if (local || state.datasetId !== host.datasetId || state.epoch !== epoch || state.recovery)
        throw Error('UAT_STATE_REFUSED')
      // No durable evidence of a clean shutdown. Require a new review before automated assignment.
      if (activate && (await repo.setAutoHold(true))) {
        await new PgSystemAudit(uow.resolve).record(
          tx,
          host.datasetId,
          { epoch, mode: 'AUTO_ASSIGN', autoPaused: true },
          'DISPATCH_AUTO_HELD'
        )
      }
    })
  }
  const events = local?.events ?? new BoardEvents()
  const readBinding: Binding = async (tx, lock) => {
    const state = await resources.forTransaction(tx).operations(lock)
    return { id: state.datasetId, recovery: state.recovery, epoch: state.epoch }
  }
  const scope = new PgIdentityScope(uow.resolve, readBinding)
  const deps: WebDependencies = {
    ...limits,
    uow,
    uid: randomUUID,
    datasetId: host.datasetId,
    secrets,
    scope,
    stations: new PgWorkstationScope(uow.resolve),
    revokeStreams: (user, session) => events.revoke(user, session),
    async employee(tx, employeeId) {
      const person = await resources.linkedEmployee(tx, employeeId)
      return person
        ? {
            employeeId: person.id,
            active: person.employment === 'ACTIVE',
            canExamine: person.canExamine,
            canTreat: person.canTreat
          }
        : null
    }
  }
  const sessions = new WithWebSession(deps)
  const worklist = new ReadWorklist(new PgWorklist(uow.resolve))
  function measurementKey(actor: MeasurementActor, command: MeasurementCommand) {
    return {
      actor: actor.accountId,
      key: command.key,
      epoch: command.expectedRecoveryEpoch,
      operation: 'visit.measurement',
      expectedConfigVersion: command.expectedConfigVersion,
      reason: 'MEASURED',
      payload: { ...command, position: actor.position, employeeId: actor.employeeId }
    }
  }
  const measurement = new ConfirmVisitMeasurement({
    clinical: new PgMeasurement(uow.resolve),
    state: (tx) => resources.forTransaction(tx).operations(true),
    claim: (tx, actor, command) => scope.forTransaction(tx).claim(measurementKey(actor, command)),
    advance: (tx, user) => resources.forTransaction(tx).advance(user, false),
    audit: (tx, actor, id, version, now, reviewRequired) =>
      scope.forTransaction(tx).audit(
        {
          actor: actor.accountId,
          event: 'VISIT_MEASURED',
          entityType: 'visit',
          entity: id,
          reason: 'MEASURED',
          at: now,
          before: { version: version - 1 },
          after: {
            version,
            station: actor.stationId,
            position: actor.position,
            employeeId: actor.employeeId,
            recordedAt: now,
            reviewRequired: !!reviewRequired
          }
        },
        []
      ),
    remember: (tx, actor, command, receipt) =>
      scope.forTransaction(tx).remember(measurementKey(actor, command), receipt)
  })
  function referralKey(actor: ReferralActor, input: ReferralInput) {
    return {
      actor: actor.accountId,
      key: input.key,
      epoch: input.expectedRecoveryEpoch,
      operation: 'visit.referral',
      expectedConfigVersion: input.expectedConfigVersion,
      reason: input.action,
      payload: { ...input, position: actor.position }
    }
  }
  const hours = new PgWorkingTime(uow.resolve)
  const shifts: ShiftDependencies = {
    catalog: resources,
    hours,
    claim: (tx, input) => scope.forTransaction(tx).claim(input),
    remember: (tx, input, result) => scope.forTransaction(tx).remember(input, result),
    audit: (tx, entry) => scope.forTransaction(tx).audit(entry, [])
  }
  const readTime = new ReadWorkingTime(shifts)
  const adjustTime = new AdjustWorkingTime(shifts)
  const jobs = new PgReferrals(uow.resolve)
  const switches = new PgSettings(uow.resolve)
  async function recipients(tx: Parameters<typeof uow.resolve>[0], position: 'RECORDS' | 'DOCTOR', target?: string) {
    const list = await new PgRecipients(uow.resolve(tx)).candidates(position, target)
    const ids = list.flatMap((a) => (a.employeeId ? [a.employeeId] : []))
    const staff = ids.length ? await resources.forTransaction(tx).list('employees', ids, !!target) : []
    const eligible = new Set(
      staff.filter((s) => s.employment === 'ACTIVE' && (position === 'RECORDS' || s.canExamine)).map((s) => s.id)
    )
    return list
      .filter((a) => (a.employeeId ? eligible.has(a.employeeId) : position === 'RECORDS'))
      .map(({ id, name }) => ({ id, name }))
  }
  const referrals: ReferralDependencies = {
    clinical: jobs,
    state: async (tx, lock) => ({
      ...(await resources.forTransaction(tx).operations(lock)),
      dedicatedRecords: await switches.dedicated(tx)
    }),
    async candidates(tx, desk, target) {
      if (desk === 'RECORDS') return recipients(tx, (await switches.dedicated(tx)) ? 'RECORDS' : 'DOCTOR', target)
      const accounts = await new PgRecipients(uow.resolve(tx)).candidates(desk, target)
      const ids = accounts.flatMap((a) => (a.employeeId ? [a.employeeId] : []))
      const staff = await resources.forTransaction(tx).list('employees', ids, !!target)
      let outside = new Set<string>()
      if (desk === 'GUIDE') {
        const { snapshot, now } = await resources.forTransaction(tx).operations(false)
        if (!snapshot || snapshot.start > now || now >= snapshot.end) return []
        outside = await hours.outsideHours(tx, ids, snapshot.key, now, snapshot.originalEnd)
      }
      return accounts
        .filter(
          (a) =>
            !!a.employeeId &&
            !outside.has(a.employeeId) &&
            staff.some((s) => s.id === a.employeeId && s.employment === 'ACTIVE' && s.duty === 'ON_DUTY' && !s.pending)
        )
        .map(({ id, name }) => ({ id, name }))
    },
    claim: (tx, actor, input) => scope.forTransaction(tx).claim(referralKey(actor, input)),
    async finish(tx, actor, input, before, after, now) {
      const store = scope.forTransaction(tx)
      const receipt = {
        ...(await resources.forTransaction(tx).advance(actor.accountId, false)),
        pending: false,
        value: input.action === 'TRANSFER_RECORD' ? { transferred: true } : after
      }
      await store.audit(
        {
          actor: actor.accountId,
          event: input.action,
          entityType: 'visit',
          entity: input.visitId,
          reason: input.action,
          at: now,
          before,
          after: { ...after, station: actor.stationId, position: actor.position }
        },
        []
      )
      await store.remember(referralKey(actor, input), receipt)
      return receipt
    }
  }
  const changeReferral = new ChangeReferral(referrals)
  const targets = new ReadReferralTargets(referrals)
  const tokens = new BrowserTokens(
    uow,
    new PgTokens(uow.resolve),
    jwtCodec(host.datasetId),
    secrets,
    deps.revokeStreams
  )
  const app = express().disable('x-powered-by')
  const templates = new PgTemplates(uow.resolve)
  const admin = new PgWebAdmin(uow.resolve)
  const accounts = new SaveWebAccount(deps, admin, templates)
  const recordDesk = new RecordDeskHandover(deps, switches, jobs, recipients)
  const controls = (access: WebDependencies) => ({
    administration: webAdminRouter(
      new ReadDirectory(access, admin),
      new SaveWebAccount(access, admin, templates),
      new ActiveSessions(access, admin),
      new WorkflowSettings(access, switches, new PgOrderDrafts(uow.resolve)),
      new RecordDeskHandover(access, switches, jobs, recipients),
      () => events.publish()
    ),
    templates: templateRouter(new ListTemplates(access, templates), new ManageTemplate(access, templates))
  })
  const defaults = recordDelivery(uow)
  const periods = periodPolicy ?? defaults.period
  const entry = webLegacyEntry(
    uow,
    deps,
    sessions,
    () => events.publish(),
    legacyPolicy ?? defaults.legacy,
    legacyPolicy ? undefined : defaults.courseRead
  )
  const station = new CheckWorkstation(deps)
  const router = webAccessRouter(
    host,
    {
      ...(local ? controls(deps) : { management: webManagement(uow, deps, readBinding, resources, events, controls) }),
      importEnabled: async (tx) => (await switches.read(tx, false)).history,
      workbook: webHistory(uow, deps, sessions, resources, () => events.publish()),
      legacyEntry: entry.router,
      periods: webPeriods(uow, deps, entry.periods, periods),
      ...(imagePolicy ? { patientImages: webPatientImages(uow, sessions, imagePolicy) } : {}),
      flow: clinicalFlow(uow, deps, resources, referrals, entry.targets, periods, !!imagePolicy),
      station,
      login: new WebLogin(deps),
      change: new ChangeWebPosition(deps),
      worklist: async (tx, actor, filter) => {
        const { epoch, configVersion } = await resources.forTransaction(tx).operations(false)
        return { ...(await worklist.execute(tx, actor, filter)), epoch, configVersion }
      },
      measure: (tx, actor, command) => measurement.execute(tx, actor, command),
      changeReferral: (tx, actor, input) => changeReferral.execute(tx, actor, input),
      targets: (tx, actor) => targets.execute(tx, actor),
      readTime: (tx, actor) => readTime.execute(tx, actor),
      adjustTime: (tx, actor, input) => adjustTime.execute(tx, actor, input),
      logout: new WebLogout(deps),
      sessions,
      events,
      digest: secrets.digest,
      revision: (tx) => resources.forTransaction(tx).operations(false)
    },
    limits.attemptsPerMinute,
    tokens,
    local
  )
  app.use('/api/v1', router)
  async function serveClient(directory: string) {
    if (local) throw new Error('Use the local portal for demo assets')
    const template = await readFile(resolve(directory, 'index.html'), 'utf8')
    if (!template.includes('</head>') || /name=["']clinicflow-(origin|dataset)["']/.test(template))
      throw new Error('Invalid web template')
    const html = template.replace(
      '</head>',
      `<meta name="clinicflow-origin" content="${host.origin}"><meta name="clinicflow-dataset" content="${host.datasetId}"></head>`
    )
    app.use(stationWeb(host, station, resolve(directory, 'assets'), html))
    return app
  }
  return {
    app,
    router,
    sessions,
    events,
    serveClient,
    checkHost,
    background(epoch: string, verify: () => Promise<void>, failure: () => void, onReminder?: () => void) {
      if (local) throw Error('HOST_ONLY')
      return webBackground(uow, deps, resources, events, epoch, verify, failure, onReminder)
    },
    // Operator console only. These dependencies are never passed to the station router.
    administration: {
      initialize: new InitializeOwner(deps),
      login: new Login(deps),
      logout: new Logout(deps),
      accounts,
      async setupResources(digest: string) {
        const binding = await uow.run(async (tx) => {
          const actor = await authenticated(deps, scope.forTransaction(tx), digest, { permission: 'resources:manage' })
          const state = await resources.forTransaction(tx).operations(false)
          return { actor: actor.id, expectedConfigVersion: state.configVersion, expectedRecoveryEpoch: state.epoch }
        })
        const setup = {
          uow,
          catalog: resources,
          datasetId: host.datasetId,
          uid: randomUUID,
          security: new TransactionSecurity(deps, () => digest),
          clinical: new PgClinicalReader(uow.resolve),
          publish: () => events.publish(),
          notifyFailure: () => console.error('Setup notification failed')
        }
        const directory = new PgConditions(uow.resolve)
        return {
          binding,
          ...catalogUseCases(setup),
          directory: new ReadConditions(setup, directory),
          conditions: new ChangeCondition(setup, directory)
        }
      },
      recordDesk,
      register: new RegisterWorkstation(deps),
      revoke: new RevokeWorkstation(deps)
    }
  }
}
