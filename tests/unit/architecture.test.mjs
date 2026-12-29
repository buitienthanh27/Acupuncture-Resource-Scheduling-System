import path from 'node:path'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { expect, it } from 'vitest'
import { checkFile, checkWebFile } from '../../scripts/architecture.mjs'

const web = path.resolve('src/frontend/src')
const inspect = (file, source) =>
  checkWebFile(web, path.join(web, file), source, {
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    paths: { '@clinic/*': [path.join(web, '*')] },
    pathsBasePath: process.cwd()
  })

it('keeps API, shared UI and contracts independent of page and feature implementations', () => {
  expect(inspect('apis/new.api.ts', "import type {Job} from '../features/clinical/types'")).toHaveLength(1)
  expect(inspect('shared/ui/New.tsx', "export * from '@clinic/pages/MedicalRecords'")).toHaveLength(1)
  expect(inspect('types/new.type.ts', "type V = import('../pages/MedicalRecords').View")).toHaveLength(1)
  expect(inspect('utils/new.ts', "import('../features/account/client')")).toHaveLength(1)
  expect(inspect('apis/clinical.api.ts', "import type {Stamp} from '../features/clinical/types'")).toEqual([])
  expect(inspect('apis/clinical.api.ts', "import {can} from '../features/clinical/types'")).toHaveLength(1)
  expect(inspect('apis/new.api.ts', "import {request} from '../utils/http'")).toEqual([])
})

it('isolates page internals from other pages, shared components and hooks', () => {
  expect(inspect('pages/HistoryImport/View.tsx', "import '../MedicalRecords/Record.module.css'")).toHaveLength(1)
  expect(inspect('pages/MedicalRecords/View.tsx', "import './Record.module.css'")).toEqual([])
  expect(inspect('components/Pill/Pill.tsx', "import('../../pages/MedicalRecords')")).toHaveLength(1)
  expect(inspect('hooks/useQueue.ts', "require('../pages/MedicalRecords')")).toHaveLength(1)
})

const root = path.resolve('src/backend')
const options = {
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  paths: {
    '@db/*': [path.join(root, 'infrastructure/database/*')],
    '@driver': [path.resolve('node_modules/@types/pg/index.d.ts')],
    '@orm': [path.resolve('node_modules/drizzle-orm/index.d.ts')],
    '@ports/*': [path.join(root, 'application/ports/*')],
    '@contracts/*': [path.join(root, 'application/contracts/*')]
  },
  pathsBasePath: process.cwd()
}
const check = (file, source) => checkFile(root, path.join(root, file), source, options)
const patient = 'application/use-cases/patients/patients.ts'
const contract = 'application/contracts/resources.ts'
const router = 'presentation/routers/patients.ts'

it('mounts the central extension migration read-only on first database initialization', () => {
  const sql = 'src/backend/infrastructure/database/migrations/001_extensions.sql'
  const compose = readFileSync('docker-compose.yml', 'utf8')
  const mounts = compose.split(/\r?\n/).filter((line) => line.includes('/docker-entrypoint-initdb.d/'))
  expect(mounts.map((line) => line.trim())).toEqual([
    '- ./' + sql + ':/docker-entrypoint-initdb.d/001_extensions.sql:ro'
  ])
  expect(readFileSync(sql, 'utf8')).toContain('btree_gist')
})

it.each([
  'modules/clinical-operations/domain/intake.ts',
  'shared/domain/time-range.ts',
  'application/use-cases/unknown/case.ts',
  'domain/clinical/application/case.ts',
  'presentation/routers/unknown.ts',
  'application/ports/unknown.ts',
  'infrastructure/repositories/other/data.ts'
])('rejects unclassified file %s even without imports', (file) => {
  expect(check(file, '')).toEqual([path.normalize(file) + ': unclassified backend file'])
})

it.each([
  ['domain/shared/a.ts', "import type { Pool } from 'pg'"],
  ['infrastructure/repositories/clinical/queries.ts', "import { drizzle } from 'drizzle-orm/node-postgres'"],
  ['infrastructure/repositories/resources/other.ts', "import { eq } from '@orm'"],
  ['bootstrap/app.ts', "import { sql } from 'drizzle-orm'"],
  ['domain/shared/a.ts', "export * from '../../infrastructure/database/pg-pool.js'"],
  ['domain/shared/a.ts', "import '../clinical/intake.js'"],
  ['domain/clinical/a.ts', "import '../resources/calendar.js'"],
  ['domain/clinical/a.ts', "import type { EmployeeInfo } from '@contracts/resources.js'"],
  ['domain/clinical/a.ts', "type Row = import('pg').QueryResult"],
  ['domain/clinical/a.ts', "const x = require('express')"],
  ['domain/clinical/a.ts', "export * from 'electron'"],
  ['domain/resources/a.ts', "import type { X } from '@db/pg-unit-of-work.js'"],
  [patient, "export type { Pool } from '@driver'"],
  [patient, "import('zod')"],
  [patient, "import x = require('@ports/identity.js')"],
  [patient, "import type { Dependencies } from '../../ports/resources.js'"],
  [patient, "export type { Dependencies } from '@ports/resources.js'"],
  [patient, "type X = import('@ports/resources.js').Dependencies"],
  [patient, "import('../resources/command.js')"],
  [patient, "import '../../../bootstrap/app.js'"],
  [contract, "export type { Dependencies } from '../ports/resources.js'"],
  [contract, 'export const value = 123'],
  [router, "export * from '../../infrastructure/database/pg-pool.js'"],
  [router, "import './catalog.js'"],
  [router, "import '../../config/settings.js'"],
  [router, "import type { Pool } from 'pg'"],
  [router, "export type { Pool } from '@driver'"],
  [router, "import './missing.js'"],
  [router, 'import(runtimePath)'],
  ['infrastructure/repositories/clinical/desk.ts', "import '../../../presentation/routers/patients.js'"],
  ['infrastructure/repositories/clinical/desk.ts', "import '../resources/pg-catalog.js'"],
  ['infrastructure/repositories/clinical/desk.ts', "import 'express'"],
  ['common/logging.ts', "import '../application/ports/resources.js'"],
  ['main.ts', "import './infrastructure/database/pg-pool.js'"]
])('rejects forbidden dependency in %s (%s)', (file, source) => {
  const errors = check(file, source)
  expect(errors).toHaveLength(1)
  expect(errors[0]).toContain(':1 -> ')
})

it.each([
  ['domain/clinical/a.ts', "import { DomainError } from '../shared/domain-error.js'"],
  [patient, "import type { EmployeeInfo } from '@contracts/resources.js'"],
  [patient, "import type { RepositoryScope } from '../../ports/repository-scope.js'"],
  [patient, "import type { OrderDependencies } from '@ports/clinical/orders.js'"],
  ['application/use-cases/examinations/initial-exams.ts', "import '../patients/desk-actions.js'"],
  ['application/use-cases/treatments/courses.ts', "import '../../../domain/clinical/intake.js'"],
  [contract, 'export interface Info { name: string }'],
  [router, "import 'express'"],
  [router, "import '../../application/use-cases/treatments/orders.js'"],
  ['infrastructure/repositories/clinical/desk.ts', "import type { PoolClient } from 'pg'"],
  ['infrastructure/repositories/clinical/desk.ts', "import type { PoolClient } from '@driver'"],
  ['bootstrap/container.ts', "import '../infrastructure/repositories/resources/pg-catalog.js'"],
  ['main.ts', "import './bootstrap/startup.js'"]
])('allows dependency in %s (%s)', (file, source) => {
  expect(check(file, source)).toEqual([])
})
