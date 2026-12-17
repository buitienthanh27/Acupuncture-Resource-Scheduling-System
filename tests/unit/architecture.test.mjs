import path from 'node:path'
import ts from 'typescript'
import { expect, it } from 'vitest'
import { checkFile } from '../../scripts/architecture.mjs'

const root = path.resolve('src/backend')
const options = {
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  paths: { '@db/*': [path.join(root, 'shared/infrastructure/*')], '@driver': ['pg'] },
  pathsBasePath: process.cwd(),
}
const check = (folder, source) => checkFile(root, path.join(root, folder, 'fixture.ts'), source, options)

it.each([
  ['shared/domain', "import type { Pool } from 'pg'"],
  ['shared/domain', "export * from '../infrastructure/pg-pool.js'"],
  ['modules/clinical-operations/application', "export type { Pool } from '@driver'"],
  ['modules/resources-catalog/domain', "import type { X } from '@db/pg-unit-of-work.js'"],
  ['modules/clinical-operations/domain', "type Row = import('pg').QueryResult"],
  ['modules/identity-audit-reporting/contracts', "import('zod')"],
  ['modules/clinical-operations/application', "import x from '../../resources-catalog/application/ports/repository-scope.js'"],
  ['shared/domain', "const x = require('express')"],
  ['shared/domain', "export * from 'electron'"],
  ['modules/resources-catalog/presentation', "export * from '../../../shared/infrastructure/pg-pool.js'"],
])('rejects forbidden dependency in %s (%s)', (layer, source) => {
  expect(check(layer, source)).toHaveLength(1)
})

it('permits only the public contract of another module in application', () => {
  expect(check('modules/clinical-operations/application', "import '../../resources-catalog/contracts/index.js'")).toEqual([])
})
