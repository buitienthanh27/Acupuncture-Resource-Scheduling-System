import ts from 'typescript'
import path from 'node:path'
import { isBuiltin } from 'node:module'
import { fileURLToPath } from 'node:url'

// Keys ending in / cover files directly inside one group, never nested groups.
const owners = new Map()
for (const [owner, groups] of Object.entries({
  'clinical-operations': [
    'application/contracts/reporting.ts', 'application/contracts/worklist.ts', 'application/contracts/referrals.ts', 'application/contracts/clinical-flow.ts', 'domain/clinical/', 'application/ports/clinical/', 'application/use-cases/patients/',
    'domain/scheduling/', 'application/use-cases/scheduling/', 'infrastructure/workers/scheduling/',
    'presentation/routers/execution.ts', 'presentation/routers/dispatch.ts', 'presentation/schemas/simulation.ts',
    'application/use-cases/examinations/', 'application/use-cases/treatments/',
    'infrastructure/repositories/clinical/', 'infrastructure/excel/history-workbook.ts',
    'presentation/routers/patients.ts', 'presentation/routers/history-import.ts', 'presentation/routers/legacy-entry.ts',
    'presentation/routers/patient-images.ts',
  ],
  'resources-catalog': [
    'domain/resources/', 'application/ports/resources.ts', 'application/contracts/resources.ts',
    'application/use-cases/resources/', 'infrastructure/repositories/resources/',
    'infrastructure/database/initialize-catalog.ts', 'presentation/routers/catalog.ts',
    'presentation/schemas/catalog.ts', 'application/ports/conditions.ts', 'presentation/schemas/conditions.ts',
  ],
  'identity-audit-reporting': [
    'domain/reporting/', 'application/ports/reporting.ts', 'application/use-cases/reporting/',
    'infrastructure/repositories/reporting/', 'presentation/routers/service-values.ts',
    'infrastructure/excel/daily-workbook.ts', 'presentation/routers/reports.ts', 'presentation/routers/record-periods.ts',
    'domain/identity/', 'application/ports/identity.ts', 'application/ports/browser.ts', 'application/ports/workstations.ts', 'application/ports/recovery.ts', 'application/use-cases/identity/',
    'infrastructure/repositories/identity/', 'infrastructure/security/argon.ts', 'infrastructure/security/jwt.ts', 'presentation/routers/browser.ts', 'presentation/routers/templates.ts', 'presentation/routers/web-admin.ts', 'presentation/routers/identity.ts', 'presentation/routers/web-access.ts', 'presentation/routers/web-management.ts', 'presentation/routers/station-web.ts', 'presentation/routers/clinical-flow.ts', 'presentation/routers/operations.ts', 'presentation/routers/board-events.ts',
  ],
  shared: [
    'domain/shared/', 'application/ports/repository-scope.ts', 'application/use-cases/system/',
    'infrastructure/database/pg-dispatch-lease.ts', 'infrastructure/database/pg-pool.ts', 'infrastructure/database/pg-readiness.ts',
    'infrastructure/database/pg-unit-of-work.ts', 'infrastructure/database/pg-read-snapshot.ts', 'presentation/routers/health.ts',
  ],
  startup: ['bootstrap/', 'config/settings.ts', 'config/web.ts', 'common/logging.ts', 'main.ts'],
})) {
  for (const group of groups) owners.set(group, owner)
}

function classify(root, file) {
  const relative = path.relative(root, file).split(path.sep).join('/')
  const group = relative.slice(0, relative.lastIndexOf('/') + 1)
  const owner = owners.get(relative) ?? owners.get(group)
  if (!owner) return null
  return { owner, layer: relative.split('/')[0], contract: group === 'application/contracts/' }
}

function allowed(from, to) {
  if (!to) return false
  if (from.layer === 'bootstrap') return true
  if (from.layer === 'main.ts') return ['bootstrap', 'config'].includes(to.layer)
  if (from.owner === 'startup') return from.layer === to.layer
  const same = from.owner === to.owner || to.owner === 'shared'
  if (from.contract) return to.contract && same
  if (from.layer === 'domain') return same && to.layer === 'domain'
  return to.contract || (same && [from.layer, 'application', 'domain'].includes(to.layer))
}

// Resolve with the project's compiler options, including path aliases and .js -> .ts.
export function checkFile(root, file, source, options) {
  const from = classify(root, file)
  const name = path.relative(root, file)
  if (!from) return [name + ': unclassified backend file']
  const core = ['domain', 'application'].includes(from.layer)
  const problems = []
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
  function report(node, detail) {
    const line = ast.getLineAndCharacterOfPosition(node.getStart()).line + 1
    problems.push(name + ':' + line + ' -> ' + detail)
  }
  function check(node) {
    if (!ts.isStringLiteralLike(node)) return report(node, 'computed import')
    const specifier = node.text
    const target = ts.resolveModuleName(specifier, file, options, ts.sys).resolvedModule
    const external = target ? target.isExternalLibraryImport : isBuiltin(specifier)
    if (external) {
      // Use the resolved path so a tsconfig alias cannot hide a database or HTTP driver.
      const resolved = target?.resolvedFileName.replaceAll('\\', '/') ?? ''
      const driver = resolved.match(/\/node_modules\/(?:@types\/)?(pg|express|drizzle-orm)\//)?.[1]
      if (core || (driver === 'pg' && from.layer !== 'infrastructure')
        || (driver === 'drizzle-orm' && !/^infrastructure\/repositories\/resources\/(pg-conditions|condition-tables)\.ts$/.test(name.split(path.sep).join('/')))
        || (driver === 'express' && !['presentation', 'bootstrap'].includes(from.layer))) report(node, specifier)
    } else if (!target || !allowed(from, classify(root, target.resolvedFileName))) {
      report(node, specifier)
    }
  }
  if (from.contract) {
    for (const statement of ast.statements) {
      if (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)
        || (ts.isImportDeclaration(statement) && statement.importClause?.isTypeOnly)
        || (ts.isExportDeclaration(statement) && statement.isTypeOnly)) continue
      report(statement, 'public contracts must be type-only')
    }
  }
  visitImports(ast,check)
  return problems
}

function visitImports(ast,check) {
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) check(node.moduleSpecifier)
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) check(node.argument.literal)
    if (ts.isExternalModuleReference(node)) check(node.expression)
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword
      || ts.isIdentifier(node.expression) && node.expression.text === 'require')) check(node.arguments[0] ?? node)
    ts.forEachChild(node, visit)
  }
  visit(ast)
}

// Explicit migration debt. Remove an edge as soon as its shared contract moves out of features.
const priorWebEdges = new Set([
  'apis/clinical.api.ts -> type features/clinical/types.ts',
  'apis/clinical.api.ts -> type features/resources/resources.ts',
  'apis/medical-record.api.ts -> type features/clinical/types.ts',
  'shared/ui/Feedback.tsx -> features/resources/Art.tsx',
  'utils/http.ts -> features/account/client.ts',
])

export function checkWebFile(root,file,source,options) {
  const relative = name => path.relative(root,name).split(path.sep).join('/')
  const name = relative(file)
  const [layer,page] = name.split('/')
  const base = ['apis','types','utils','shared'].includes(layer)
  if (!base && !['components','hooks','pages'].includes(layer)) return []
  const ast = ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true)
  const problems = []
  visitImports(ast,node=>{
    const line = ast.getLineAndCharacterOfPosition(node.getStart()).line+1
    const reject = detail => problems.push(name+':'+line+' -> '+detail)
    if (!ts.isStringLiteralLike(node)) return reject('computed import')
    const target = ts.resolveModuleName(node.text,file,options,ts.sys).resolvedModule
    if (target?.isExternalLibraryImport) return
    // Relative CSS modules need the same boundary check even without declarations.
    if (!target && !node.text.startsWith('.')) return
    const dest = relative(target?.resolvedFileName ?? path.resolve(path.dirname(file),node.text))
    const [folder,other] = dest.split('/')
    if (folder==='pages' && (layer!=='pages' || page!==other)) reject(dest)
    if (base && folder==='features') {
      const type = ts.isImportDeclaration(node.parent) && node.parent.importClause?.isTypeOnly
      if (!priorWebEdges.has(name+' -> '+(type?'type ':'')+dest)) reject(dest)
    }
  })
  return problems
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve('src/backend')
  const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile)
  const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd())
  const problems = []
  const layers = ['domain', 'application', 'infrastructure', 'presentation', 'bootstrap']
  for (const layer of layers) {
    if (!ts.sys.directoryExists(path.join(root, layer))) problems.push('Missing layer: ' + layer)
  }
  for (const folder of ts.sys.getDirectories(root)) {
    if (![...layers, 'common', 'config'].includes(folder)) problems.push('Unknown backend folder: ' + folder)
  }
  const files = ts.sys.readDirectory(root, ['.ts', '.tsx', '.mts', '.cts', '.js', '.mjs', '.cjs'])
  for (const file of files) {
    problems.push(...checkFile(root, file, ts.sys.readFile(file), options))
  }
  const frontend = path.resolve('src/frontend')
  const web = path.join(frontend,'src')
  const configPath = path.join(frontend,'tsconfig.json')
  const webConfig = ts.readConfigFile(configPath,ts.sys.readFile).config
  const settings = ts.parseJsonConfigFileContent(webConfig,ts.sys,frontend,{},configPath)
  const sources = ts.sys.readDirectory(web,['.ts','.tsx','.mts','.cts','.js','.mjs','.cjs'])
  for (const file of sources) problems.push(...checkWebFile(web,file,ts.sys.readFile(file),settings.options))
  if (problems.length) {
    console.error(problems.join('\n'))
    process.exitCode = 1
  } else console.info('Architecture checks passed for five layers, three owners and ' + files.length +
    ' backend files. Checked import boundaries in the web source tree ('+sources.length+' files).')
}
