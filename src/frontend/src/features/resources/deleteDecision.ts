import { writeIntent } from './api'
import type { ConditionCatalog, Group } from './Conditions'
import type { Controls } from './useAdministration'
import type { Room } from './Directory'

type Entity = 'room' | 'group' | 'detail'
export function deleteDecision(ui: Controls, data: ConditionCatalog, entity: Entity, row: Group | Room) {
  const title = entity === 'group' ? 'nhóm' : entity === 'room' ? 'phòng' : 'bệnh'
  return {
    title: 'Xóa ' + title + ' ' + row.name + '?',
    message: row.code + ' · Xóa vĩnh viễn mục này trong bộ dữ liệu thử.',
    danger: true,
    action: 'Xóa dữ liệu thử',
    run: () =>
      ui.submit(
        writeIntent(
          data,
          'POST',
          'catalog/conditions',
          { kind: 'remove', entity, id: row.id, version: row.version },
          'Xóa ' + title + ' thử ' + row.code
        )
      )
  }
}
