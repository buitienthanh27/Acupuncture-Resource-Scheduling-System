import ts from 'typescript'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const modules = ['resources-catalog', 'clinical-operations', 'identity-audit-reporting']
const layers = ['contracts', 'application', 'domain', 'infrastructure', 'presentation']
function classify(root, file) {
  const [folder, name, layer] = path.relative(root, file).split(path.sep)
  if (folder === 'shared') return { owner: folder, layer: name }
  if (folder === 'modules' && modules.includes(name)) return { owner: name, layer }
  return { owner: folder, layer: folder }
}

function allowed(from, to) {
  const same = to.owner === from.owner
  if (from.layer === 'contracts') return to.layer === 'contracts' && same
  if (from.layer === 'domain') return to.layer === 'domain' && (same || to.owner === 'shared')
  if (to.layer === 'contracts') return true
  if (!same && to.owner !== 'shared') return false
  if (from.layer === 'application') return ['domain', 'application'].includes(to.layer)
  return [from.layer, 'application', 'domain'].includes(to.layer)
}

// Resolve with the project's compiler options, including path aliases and .js -> .ts.
export function checkFile(root, file, source, options) {
  const from = classify(root, file)
  const core = ['contracts', 'domain', 'application'].includes(from.layer)
  const problems = []
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
  function check(node) {
    const specifier = ts.isStringLiteralLike(node) ? node.text : undefined
    const target = specifier && ts.resolveModuleName(specifier, file, options, ts.sys).resolvedModule
    const internal = target && !target.isExternalLibraryImport
    if (!specifier || (internal ? !allowed(from, classify(root, target.resolvedFileName)) : core)) {
      const line = ast.getLineAndCharacterOfPosition(node.getStart()).line + 1
      problems.push(path.relative(root, file) + ':' + line + ' -> ' + (specifier ?? 'computed import'))
    }
  }
  function visit(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) check(node.moduleSpecifier)
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) check(node.argument.literal)
    if (ts.isExternalModuleReference(node)) check(node.expression)
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword
      || ts.isIdentifier(node.expression) && node.expression.text === 'require')) check(node.arguments[0] ?? node)
    ts.forEachChild(node, visit)
  }
  visit(ast)
  return problems
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve('src/backend')
  const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile)
  const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd())
  const problems = []
  for (const owner of modules) for (const layer of layers) {
    if (!ts.sys.directoryExists(path.join(root, 'modules', owner, layer))) problems.push(owner + '/' + layer)
  }
  for (const name of ts.sys.getDirectories(path.join(root, 'modules'))) {
    if (!modules.includes(name)) problems.push('Unknown module: ' + name)
  }
  for (const folder of ['modules', 'shared']) {
    for (const file of ts.sys.readDirectory(path.join(root, folder), ['.ts', '.tsx', '.mts', '.cts'])) {
      problems.push(...checkFile(root, file, ts.sys.readFile(file), options))
    }
  }
  if (problems.length) {
    console.error(problems.join('\n'))
    process.exitCode = 1
  } else console.info('Architecture checks passed for shared and three modules')
}
