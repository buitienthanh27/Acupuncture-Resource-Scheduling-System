import type { TransactionContext as Tx } from '../../domain/shared/transaction-context.js'
import type {
  PhaseRule,
  ConditionGroup,
  ConditionDetail,
  ClinicRoom,
  Removable,
  TemplateVersion,
  TreatmentTemplate
} from '../../domain/resources/conditions.js'

export interface Conditions {
  rules(tx: Tx): Promise<PhaseRule[]>
  endRule(tx: Tx, id: string): Promise<void>
  approveRule(
    tx: Tx,
    r: Pick<PhaseRule, 'groupId' | 'machineVersionId' | 'directVersionId' | 'allowSameEmployee'>,
    actor: string
  ): Promise<PhaseRule>
  rooms(tx: Tx): Promise<ClinicRoom[]>
  details(tx: Tx): Promise<ConditionDetail[]>
  saveDetail(tx: Tx, value: ConditionDetail, create: boolean): Promise<ConditionDetail>
  saveRoom(tx: Tx, value: Omit<ClinicRoom, 'stations'>, create: boolean): Promise<Omit<ClinicRoom, 'stations'>>
  remove(tx: Tx, entity: Removable, id: string, version: number): Promise<void>
  disposable(tx: Tx): Promise<boolean>
  groups(tx: Tx): Promise<ConditionGroup[]>
  templates(tx: Tx, groupId?: string): Promise<TemplateVersion[]>
  create(tx: Tx, group: ConditionGroup): Promise<ConditionGroup>
  update(tx: Tx, group: ConditionGroup): Promise<ConditionGroup>
  publish(tx: Tx, groupId: string, template: TreatmentTemplate, actor: string): Promise<TemplateVersion>
  withdraw(tx: Tx, groupId: string): Promise<void>
}
