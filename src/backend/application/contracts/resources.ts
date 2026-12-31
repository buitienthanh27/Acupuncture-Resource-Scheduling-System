export type PriceAction = { version: number } & (
  | { type: 'RATE'; kind: 'EXAM' | 'PROCEDURE' | 'MACHINE'; target: string | null; amountVnd: string; from: number }
  | { type: 'POLICY'; mode: 'A' | 'C'; phases: Record<string, string> }
)

// Consumers supply their opaque transaction type. No repository crosses this boundary.
export interface ResourceKeys {
  employees: string[]
  beds: string[]
  machines: string[]
}
export interface EmployeeInfo {
  id: string
  code: string
  name: string
  version: number
  employment: 'ACTIVE' | 'INACTIVE'
  duty: 'ON_DUTY' | 'ON_BREAK' | 'OFF_DUTY'
  pending: 'ON_BREAK' | 'OFF_DUTY' | null
  monitorLimit: number | null
  canTreat: boolean
  canExamine: boolean
  jobTitle: string
}
export interface BedInfo {
  id: string
  code: string
  name: string
  version: number
  admin: 'ACTIVE' | 'MAINTENANCE' | 'DRAINING' | 'RETIRED'
  state: 'READY' | 'RESERVED' | 'IN_TREATMENT' | 'CLEANING'
  kind: 'TREATMENT_BED' | 'EXAM_DESK'
  zone: string
  sortOrder: number
}
export interface MachineInfo {
  id: string
  code: string
  name: string
  version: number
  admin: 'ACTIVE' | 'MAINTENANCE' | 'RETIRED'
  mobility: 'FIXED_TO_STATION' | 'PORTABLE_POOL'
  device: string
  location: string | null
  storageZone?: string | null
}
export interface DutyLoad {
  actual: number
  monitors: number
  plannedIds: string[]
  busy: { start: number; end: number | null; kind: string; plannedExamId?: string | null }[]
}
export interface ResourceSnapshot {
  employees: EmployeeInfo[]
  beds: BedInfo[]
  machines: MachineInfo[]
}
export interface DispatchConfigurationPort<Tx> {
  configuration(tx: Tx): Promise<{
    version: number
    preferences: {
      tieBreakMode: 'CONTINUITY' | 'BALANCE_LOAD'
      waitAlertBypasses: number
      waitAlertMinutes: number
      overdueReminderMinutes: number
    }
    policy: null | {
      id: string
      version: number
      uses: number
      returnDays: number
      reviewAfter: number
      maxOrderProcedures?: number | null | undefined
      categoryReviewDay?: number | null | undefined
      clinicalLimitMode?: 'CATEGORY' | 'PROCEDURE' | 'BOTH' | null | undefined
      exam: number
      between: number
      cleanup: number
      transition: number
      move: number
      candidates: number
      horizon: number
      budgetMs: number
      sequence?: 'FIXED' | 'FLEXIBLE'
      concurrentPairs: readonly (readonly [string, string])[]
    }
  }>
}
export interface ResourceCommitPort<Tx> {
  lockAndRead(tx: Tx, keys: ResourceKeys): Promise<ResourceSnapshot>
  applyBedState(tx: Tx, id: string, version: number, state: BedInfo['state']): Promise<BedInfo>
}
export interface EmployeeDutyPort<Tx> {
  readDuty(tx: Tx, id: string): Promise<{ employee: EmployeeInfo; load: DutyLoad }>
  skills(
    tx: Tx,
    employeeId: string,
    procedureId: string
  ): Promise<
    {
      start: number
      end: number | null
      procedureId: string
      skills: readonly ('DIRECT' | 'SETUP_DIRECT' | 'MACHINE_RUN' | 'CLOSEOUT')[]
    }[]
  >
  finalizePending(tx: Tx, employeeId: string, version: number, actor: string, reason: string): Promise<EmployeeInfo>
}
export interface ResourceActions<Tx> extends Pick<EmployeeDutyPort<Tx>, 'finalizePending'> {
  markFault(tx: Tx, kind: 'beds' | 'machines', id: string, version: number): Promise<void>
  relocate(tx: Tx, id: string, version: number, bed: string): Promise<void>
}
export interface DiagnosisCatalogPort<Tx> {
  diagnosisAt(tx: Tx, code: string, when: number | null): Promise<{ id: string; version: number; name: string } | null>
  activeDiagnosis(tx: Tx, id: string): Promise<boolean>
  procedurePair(tx: Tx, procedureId: string, versionId: string, historical: boolean): Promise<boolean>
}
export interface ResourceMetricsPort<Tx> {
  roster(tx: Tx): Promise<ResourceSnapshot>
}
export interface IntakeSnapshot {
  key: string
  start: number
  end: number
  originalEnd?: number
  cutoff: number
  openedAt: number
  openedBy: string
  calendarVersion: number
  extension?: { until: number; approvedBy: string; approvedAt: number; reason: string }
}
export interface IntakeDeskPort<Tx> {
  desk(
    tx: Tx,
    actor: string
  ): Promise<{
    snapshot: IntakeSnapshot | null
    gate: 'OPEN' | 'PAUSED'
    opened: boolean
    now: number
    epoch: string
    configVersion: number
    recovery: boolean
    revision: string
    intakeInHours?: boolean
    accepting: boolean
  }>
}
export interface IntakeWindowPort<Tx> extends OperatingWindowPort<Tx> {
  lockedWindow(
    tx: Tx,
    actor: string
  ): Promise<{
    snapshot: IntakeSnapshot
    gate: 'OPEN' | 'PAUSED'
    opened: boolean
    now: number
    epoch: string
    configVersion: number
    recovery: boolean
  }>
  saveWindow(tx: Tx, snapshot: IntakeSnapshot, gate: 'OPEN' | 'PAUSED'): Promise<void>
}
export interface OperatingWindowPort<Tx> {
  datasetId(tx: Tx): Promise<string>
  current(
    tx: Tx,
    lock: boolean
  ): Promise<{
    calendarVersion: number
    configVersion: number
    epoch: string
    accepting: boolean
    transferHoldMinutes?: number | undefined
    autoResumeRequired: boolean
    recovery: boolean
    now: number
    windowKey: string | null
    snapshot?: IntakeSnapshot | null
  }>
}

export interface ClinicalOption {
  id: string
  code: string
  name: string
  version: number
}
export interface PhasePermission {
  id: string
  groupId: string
  machineVersionId: string
  directVersionId: string
  allowSameEmployee: boolean
}
export interface TemplateRef {
  readonly id: string
  readonly groupId: string
  readonly version: number
}
export interface TemplateSnapshot extends TemplateRef {
  readonly fields: readonly string[]
  readonly sessions: number | null
  // Version IDs, never logical procedure IDs or the latest matching code.
  readonly procedures: readonly string[]
  readonly diagnoses: readonly string[]
}
export interface TreatmentTemplatePort<Tx> {
  templateVersion(tx: Tx, ref: TemplateRef): Promise<TemplateSnapshot | null>
}
export interface TreatmentCatalog {
  templates?: (TemplateSnapshot & { available: boolean })[]
  primaryGroups?: { id: string; name: string; code: string }[]
  phaseRules?: PhasePermission[]
  diagnoses: ClinicalOption[]
  packages: (ClinicalOption & {
    procedureIds: readonly string[]
    concurrentPairs?: readonly (readonly [string, string])[]
    defaultSessions: number | null
    sequence?: 'FIXED' | 'FLEXIBLE'
  })[]
  methods: (ClinicalOption & {
    procedureId: string
    totalMinutes: number
    steps: readonly { stepKind: string; durationMinutes: number }[]
  })[]
}
export interface HistoricalOption extends ClinicalOption {
  approvedAt: number
  endedAt: number | null
  status: string
  procedureId: string | null
}
export interface HistoryCatalog {
  diagnoses: HistoricalOption[]
  methods: HistoricalOption[]
  packages: HistoricalOption[]
}
export interface TreatmentCatalogPort<Tx> {
  treatmentOptions(tx: Tx, includeTemplates?: boolean): Promise<TreatmentCatalog>
  historyOptions(tx: Tx): Promise<HistoryCatalog>
}

export interface MachinePriceRef {
  readonly machineId: string
  readonly priceId: string
  readonly version: number
}
export interface MachinePriceRequest extends MachinePriceRef {
  readonly useId: string
  readonly actualStart: number
}
export interface PriceVersionPort<Tx> {
  // A missing pin must never resolve to today's price. VND is an exact decimal integer.
  machinePrices(
    tx: Tx,
    requests: readonly MachinePriceRequest[]
  ): Promise<readonly (MachinePriceRequest & { amountVnd: string })[]>
}

export type ServiceKey = { kind: 'EXAM' } | { kind: 'PROCEDURE'; procedureId: string }
export type ServicePrice = ServiceKey & {
  readonly id: string
  readonly version: number
  readonly amountVnd: string
  readonly from: number
  readonly until: number | null
}
export interface ServiceRatePort<Tx> {
  // The catalogue serializes writes for the same service and pins the versions at actual start.
  rates(
    tx: Tx,
    key: ServiceKey,
    start: number
  ): Promise<{
    prices: readonly ServicePrice[]
    policies: readonly { mode: 'A' | 'C'; version: number; changedAt: number }[]
  }>
}

export interface DispatchCatalog<Tx> {
  scheduling(tx: Tx): Promise<{
    mode: 'AUTO_ASSIGN' | 'RECOMMEND_ONLY'
    override: 'FIXED' | 'FLEXIBLE' | null
    qualifications: {
      employeeId: string
      procedureId: string
      start: number
      end: number | null
      skills: ('DIRECT' | 'SETUP_DIRECT' | 'MACHINE_RUN' | 'CLOSEOUT')[]
    }[]
    versions: {
      versionId: string
      name?: string
      procedureId: string
      device: string | null
      steps: {
        stepKind: 'DIRECT' | 'SETUP_DIRECT' | 'MACHINE_RUN' | 'CLOSEOUT'
        durationMinutes: number
        allowCloseoutHandoff: boolean
        requiresDoctor?: boolean | undefined
      }[]
    }[]
  }>
}

export interface DispatchControls<Tx> {
  setMode(tx: Tx, mode: 'RECOMMEND_ONLY' | 'AUTO_ASSIGN'): Promise<void>
  resume(tx: Tx): Promise<void>
}

export interface CapacityHistoryReader<Tx> {
  // A current duty flag cannot prove availability for an earlier shift.
  capacityHistory(
    tx: Tx,
    from: number,
    to: number
  ): Promise<{
    currentBeds: Pick<BedInfo, 'id' | 'admin' | 'state'>[]
    beds: string[]
    employees: string[]
    qualified: { id: string; start: number; end: number | null }[]
  }>
}

export type WorkingTime = { start: number; end: number }
export type WorkPreferences = { exam: boolean; treat: boolean }
export type ShiftViewer = { accountId: string; employeeId: string | null; position: string; stationId: string }
export type ShiftChange = {
  key: string
  windowKey: string
  expectedRecoveryEpoch: string
  expectedConfigVersion: number
} & (
  | { action: 'MY_HOURS'; start: number; end: number }
  | { action: 'OVERTIME'; end: number }
  | ({ action: 'WORK_PREFERENCES'; employeeId: string; employeeVersion: number } & WorkPreferences)
)

export interface Settings {
  version: number
  epoch: string
  dedicated: boolean
  qr: boolean
  drafts: boolean
  simulation: boolean
  history: boolean
  services: boolean
  allocation: boolean
  days: number
  basis: 'CALENDAR' | 'TREATMENT'
  periodVersion: number
}
export interface RecordResponsibility<T> {
  dedicated(tx: T): Promise<boolean>
  setDedicated(tx: T, enabled: boolean, actor: string): Promise<{ revision: string; configVersion: number }>
}
export interface SettingsStore<T> {
  read(tx: T, lock: boolean): Promise<Settings>
  save(tx: T, settings: Settings): Promise<Settings>
}

export interface PeriodPolicyVersion {
  readonly version: number
  readonly days: number
  readonly basis: Settings['basis']
  readonly effectiveAt: number
}
export interface PeriodPolicyReader<T> {
  // The active version at opening, then each change through asOf, in activation order.
  periodPolicies(tx: T, openedAt: number, asOf: number): Promise<readonly PeriodPolicyVersion[]>
}
