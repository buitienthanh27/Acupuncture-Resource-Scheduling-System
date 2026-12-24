import { boolean, integer, pgTable, uuid, varchar } from 'drizzle-orm/pg-core'

// Query mappings only. Migrations 010, 065 and 066 own DDL, grants and defaults.
function catalogColumns(codeLength: number) {
  return {
    id: uuid('id').primaryKey(),
    code: varchar('code', { length: codeLength }).notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    notes: varchar('notes', { length: 1000 }).notNull(),
    version: integer('version').notNull().default(1),
  }
}

export const groups = pgTable('condition_groups', {
  ...catalogColumns(32),
  active: boolean('active').notNull().default(true),
})
export const details = pgTable('condition_details', {
  ...catalogColumns(32),
  groupId: uuid('group_id').notNull(),
  active: boolean('active').notNull().default(true),
})
export const rooms = pgTable('clinic_rooms', catalogColumns(64))

// Only the projection used by the room count. Bed commands stay in their owner.
export const stations = pgTable('beds', {
  id: uuid('id').notNull(),
  zone: varchar('room_zone', { length: 64 }).notNull(),
})
