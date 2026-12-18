import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { createHash } from 'node:crypto';

// Read-only checks for active OpenSpec changes, synced specs, and active Docs.
// Updated on 2026-11-28 per user cleanup request: legacy drafts live in Docs/_archive/,
// process setup change is archived, and *-glossary-reference.md companions are retired.
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { values } = parseArgs({
  options: {
    root: { type: 'string', default: repo },
    report: { type: 'string' },
  },
});
const root = path.resolve(values.root);
const cliCandidates = [
  process.env.OPENSPEC_CLI,
  process.env.APPDATA && path.join(process.env.APPDATA, 'npm/node_modules/@fission-ai/openspec/bin/openspec.js'),
  path.join(repo, 'node_modules/@fission-ai/openspec/bin/openspec.js'),
].filter(Boolean);
const cli = cliCandidates.find(candidate => fs.existsSync(candidate));
if (!cli) throw new Error('OpenSpec CLI not found. Set OPENSPEC_CLI to its bin/openspec.js.');
const YAML = createRequire(cli)('yaml');
const report = {
  recordedAt: new Date().toISOString(),
  timezone: 'Asia/Ho_Chi_Minh',
  command: ['node', 'scripts/check-process.mjs', ...process.argv.slice(2)].join(' '),
  environment: { node: process.version, platform: process.platform },
  scope: 'Active OpenSpec specs/changes and active Docs integrity (excluding _archive and changes/archive)',
  checks: [],
  issues: [],
};

function within(base, target) {
  const relative = path.relative(path.resolve(base), path.resolve(target));
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`Path outside intended root: ${target}`);
  }
  return path.resolve(target);
}

function walk(directory, skipDirs = new Set()) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (skipDirs.has(entry.name)) return [];
    const target = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Unexpected link in document tree: ${target}`);
    return entry.isDirectory() ? walk(target, skipDirs) : [target];
  });
}

function runCli(args, cwd = root) {
  const result = spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, OPENSPEC_TELEMETRY: '0' },
    timeout: 30000,
    windowsHide: true,
  });
  let data;
  try { data = JSON.parse(result.stdout); } catch { data = null; }
  return {
    command: ['openspec', ...args].join(' '),
    exitCode: result.status,
    data,
    error: result.error?.message || (result.status !== 0 ? result.stderr.trim() : undefined),
  };
}

function check(name, action) {
  try {
    const details = action();
    report.checks.push({ name, result: 'Passed', details });
  } catch (error) {
    report.checks.push({ name, result: 'Failed', message: error.message });
    report.issues.push(`${name}: ${error.message}`);
  }
}

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

function markdownAnchors(markdown) {
  const anchors = new Set();
  const occurrences = new Map();
  const prose = markdown.replace(/```[\s\S]*?```/g, '');
  for (const match of prose.matchAll(/^#{1,6}\s+(.+)$/gm)) {
    const base = match[1].trim().toLowerCase()
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[^\p{L}\p{N}\p{M}_\-\s]/gu, '').replace(/\s/g, '-');
    const seen = occurrences.get(base) || 0;
    occurrences.set(base, seen + 1);
    anchors.add(seen ? `${base}-${seen}` : base);
  }
  return anchors;
}

function adrIssues(changeDir) {
  const file = path.join(changeDir, 'adr-index.md');
  if (!fs.existsSync(file)) return ['Missing adr-index.md'];
  const text = fs.readFileSync(file, 'utf8');
  const rows = text
    .split(/\r?\n/)
    .filter(line => line.startsWith('|'))
    .map(line => line.split('|').slice(1, -1).map(cell => cell.trim()));
  const field = key => rows.find(row => row[0] === key)?.[1] || '';
  const outcome = field('Review result');
  const reason = field('Reason');
  const findings = [];
  if (!['Not Applicable', 'Decisions Recorded'].includes(outcome)) findings.push('Invalid Review result');
  if (!reason || /<!--|TODO|\{.+\}/i.test(reason)) findings.push('Missing concrete Reason');
  const links = [...text.matchAll(/\[[^\]]+\]\((adr\/[^)]+\.md)\)/g)].map(match => match[1]);
  if (outcome === 'Not Applicable' && links.length) findings.push('Not Applicable index links ADR decisions');
  const decisionFiles = walk(path.join(changeDir, 'adr')).filter(target => /^\d{4}-.+\.md$/.test(path.basename(target)));
  if (outcome === 'Not Applicable' && decisionFiles.length) findings.push('Not Applicable contradicts real ADR files');
  if (outcome === 'Decisions Recorded' && !links.length) findings.push('No real ADR linked');
  for (const link of links) {
    const target = within(changeDir, path.resolve(changeDir, link));
    if (!/^\d{4}-.+\.md$/.test(path.basename(target))) findings.push(`Not a decision ADR: ${link}`);
    else if (!fs.existsSync(target)) findings.push(`Missing linked ADR: ${link}`);
    else if (!/## Status\s+(Proposed|Accepted|Deprecated|Superseded)\b/.test(fs.readFileSync(target, 'utf8'))) {
      findings.push(`Missing actual ADR status: ${link}`);
    }
  }
  return findings;
}

check('Schema contract', () => {
  const schema = YAML.parse(fs.readFileSync(path.join(root, 'openspec/schemas/intent-driven/schema.yaml'), 'utf8'));
  requireThat(schema.artifacts.find(item => item.id === 'adr')?.generates === 'adr-index.md', 'ADR output is not exact index');
  requireThat(schema.artifacts.find(item => item.id === 'specs')?.generates === 'specs/**/spec.md', 'Specs output glob mismatch');
  requireThat(schema.artifacts.find(item => item.id === 'tasks')?.requires.includes('adr'), 'ADR review dependency missing');
  return { adr: 'adr-index.md', specs: 'specs/**/spec.md' };
});

check('Active Markdown links, fences, and zero glossary-companion clutter', () => {
  const activeFiles = [
    path.join(root, 'AGENTS.md'),
    ...walk(path.join(root, 'Docs'), new Set(['_archive'])),
    ...walk(path.join(root, 'openspec/specs')),
    ...walk(path.join(root, 'openspec/changes'), new Set(['archive'])),
    ...walk(path.join(root, 'glossary')),
  ].filter(file => file.endsWith('.md'));

  for (const file of activeFiles) {
    requireThat(!file.endsWith('-glossary-reference.md'), `Retired glossary companion still present: ${file}`);
    const text = fs.readFileSync(file, 'utf8');
    requireThat(!text.includes('\uFFFD'), `Encoding error: ${file}`);
    requireThat(!/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(text), `Unexpected control character: ${file}`);
    requireThat((text.match(/^\s*```/gm) || []).length % 2 === 0, `Unclosed fence: ${file}`);
    // Only check links outside fenced code blocks
    const withoutCode = text.replace(/```[\s\S]*?```/g, '');
    for (const match of withoutCode.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      const [targetPart, fragment] = match[1].split('#');
      const target = targetPart.trim();
      if (target && !target.includes('://')) {
        const linkedFile = path.resolve(path.dirname(file), target);
        requireThat(fs.existsSync(linkedFile), `Broken link in ${path.relative(root, file)}: ${target}`);
        const relative = path.relative(root, linkedFile).replaceAll('\\', '/');
        if (fragment && linkedFile.endsWith('.md') && !relative.includes('_archive/') && !relative.includes('changes/archive/')) {
          const headingId = decodeURIComponent(fragment);
          requireThat(markdownAnchors(fs.readFileSync(linkedFile, 'utf8')).has(headingId), `Missing active anchor in ${path.relative(root, file)}: ${target}#${fragment}`);
        }
      }
    }
  }
  return { activeMarkdownFiles: activeFiles.length };
});

check('Active changes ADR review content', () => {
  const changesDir = path.join(root, 'openspec/changes');
  const activeChangeDirs = fs
    .readdirSync(changesDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && entry.name !== 'archive')
    .map(entry => path.join(changesDir, entry.name));

  requireThat(activeChangeDirs.length > 0, 'No active changes found');
  for (const dir of activeChangeDirs) {
    const findings = adrIssues(dir);
    requireThat(!findings.length, `${path.basename(dir)}: ${findings.join('; ')}`);
  }
  return { activeChangesChecked: activeChangeDirs.length };
});

check('Physical table inventory agrees with ownership and manifest', () => {
  const db = fs.readFileSync(path.join(root, 'Docs/architecture/02-database-lld.md'), 'utf8');
  const hld = fs.readFileSync(path.join(root, 'Docs/architecture/01-system-hld.md'), 'utf8');
  const tables = [...db.matchAll(/^CREATE TABLE\s+([a-z_]+)\s*\(/gm)].map(match => match[1]);
  requireThat(tables.length > 0 && new Set(tables).size === tables.length, 'Empty or duplicated physical table declarations');
  const declared = db.match(/\*\*(\d+) bảng vật lý\*\*/)?.[1];
  requireThat(Number(declared) === tables.length, `DB declares ${declared} physical tables but contains ${tables.length}`);
  const owned = [];
  const modules = [];
  for (const match of hld.matchAll(/^\| (resources-catalog|clinical-operations|identity-audit-reporting) \| (\d+): ([^|]+) \|/gm)) {
    const names = match[3].split(',').map(name => name.trim());
    requireThat(names.length === Number(match[2]), `${match[1]} count disagrees with its table list`);
    requireThat(names.every(name => tables.includes(name)), `${match[1]} lists a table not declared in DDL`);
    owned.push(...names);
    modules.push({ module: match[1], tables: names.length });
  }
  requireThat(modules.length === 3 && owned.length === tables.length && new Set(owned).size === tables.length, 'Every physical table must have exactly one module owner');
  const manifest = db.slice(db.indexOf('## 4. Manifest'));
  requireThat(manifest.includes('031_exam_reservations') && manifest.includes('040_treatment_execution'), 'Missing staged exam-to-session migration');
  requireThat(manifest.indexOf('020_identity_audit') < manifest.indexOf('030_intake_diagnoses'), 'Identity must precede clinical diagnosis FK migration');
  const columnsByTable = new Map();
  for (const block of db.matchAll(/^CREATE TABLE\s+([a-z_]+)\s*\(([\s\S]*?)^\);/gm)) {
    const columns = [...block[2].matchAll(/^\s{4}([a-z_]\w*)\s+(?:UUID|VARCHAR|INT|SMALLINT|BOOLEAN|TIMESTAMPTZ|TSTZRANGE|JSONB|TEXT|CHAR)\b/gm)].map(match => match[1]);
    requireThat(new Set(columns).size === columns.length, `${block[1]} declares a column twice`);
    columnsByTable.set(block[1], new Set(columns));
  }
  requireThat(columnsByTable.size === tables.length, 'Cannot inspect all DDL table bodies');
  const foreignKeys = [...db.matchAll(/REFERENCES\s+([a-z_]+)\s*\(([^)]+)\)/g)];
  for (const reference of foreignKeys) {
    for (const column of reference[2].split(',').map(name => name.trim())) {
      requireThat(columnsByTable.get(reference[1])?.has(column), `Unknown DDL reference: ${reference[1]}.${column}`);
    }
  }
  return { physicalTables: tables.length, modules, tables, foreignKeyReferencesInspected: foreignKeys.length, runtimeMigration: 'Not Run; SQL was inspected, not executed' };
});

check('Requirement scenario identifiers and task traceability', () => {
  const dirs = fs.readdirSync(path.join(root, 'openspec/changes'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && entry.name !== 'archive');
  const requirementsSeen = new Set();
  const scenariosSeen = new Set();
  const summaries = [];
  for (const dir of dirs) {
    const changeDir = path.join(root, 'openspec/changes', dir.name);
    const specs = walk(path.join(changeDir, 'specs')).filter(file => path.basename(file) === 'spec.md');
    const tasks = fs.readFileSync(path.join(changeDir, 'tasks.md'), 'utf8');
    const taskRows = [...tasks.matchAll(/^- \[([ xX])\] (R?\d+\.\d+) (.+)$/gm)];
    requireThat(taskRows.length === (tasks.match(/^- \[[ xX]\] /gm) ?? []).length, dir.name + ': unrecognized task ID');
    requireThat(taskRows.length > 0 && new Set(taskRows.map(row => row[2])).size === taskRows.length, `${dir.name}: missing or duplicate task IDs`);
    const header = tasks.match(/\*\*(\d+)\/(\d+) tasks/);
    const completed = taskRows.filter(row => row[1].toLowerCase() === 'x').length;
    requireThat(header && Number(header[1]) === completed && Number(header[2]) === taskRows.length, `${dir.name}: progress header does not match task checkboxes`);
    let requirementCount = 0;
    let scenarioCount = 0;
    for (const spec of specs) {
      const body = fs.readFileSync(spec, 'utf8');
      const requirements = [...body.matchAll(/^### Requirement: ([A-Z]+-\d+)\b.*$/gm)];
      for (let index = 0; index < requirements.length; index++) {
        const requirement = requirements[index];
        const id = requirement[1];
        requireThat(!requirementsSeen.has(id), `Duplicate active change requirement ID: ${id}`);
        requirementsSeen.add(id);
        requireThat(new RegExp(`\\b${id}\\b`).test(taskRows.map(row => row[3]).join('\n')), `${dir.name}: ${id} has no task reference`);
        const block = body.slice(requirement.index, requirements[index + 1]?.index ?? body.length);
        const scenarios = [...block.matchAll(/^#### Scenario: ([A-Z]+-\d+-S\d+)\b/gm)];
        requireThat(scenarios.length > 0, `${id}: missing stable scenario identifiers`);
        for (const scenario of scenarios) {
          requireThat(scenario[1].startsWith(`${id}-S`) && !scenariosSeen.has(scenario[1]), `Wrong parent or duplicate scenario: ${scenario[1]}`);
          scenariosSeen.add(scenario[1]);
        }
        requirementCount++;
        scenarioCount += scenarios.length;
      }
    }
    summaries.push({ change: dir.name, requirements: requirementCount, scenarios: scenarioCount, tasks: taskRows.length, completed });
  }
  return { changes: summaries, runtimeAcceptance: 'Not Run; structural traceability is not application testing' };
});

check('Skill metadata and retained authorization boundaries', () => {
  const skillRoot = path.join(root, '.agents/skills');
  const skills = fs.readdirSync(skillRoot, { withFileTypes: true }).filter(entry => entry.isDirectory());
  for (const entry of skills) {
    const text = fs.readFileSync(path.join(skillRoot, entry.name, 'SKILL.md'), 'utf8');
    const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    requireThat(front, `Missing frontmatter: ${entry.name}`);
    const meta = YAML.parse(front[1]);
    requireThat(meta.name === entry.name && typeof meta.description === 'string' && meta.description.length > 0, `Invalid skill metadata: ${entry.name}`);
  }
  const gitPolicy = fs.readFileSync(path.join(skillRoot, 'openspec-git-discipline/SKILL.md'), 'utf8');
  requireThat(gitPolicy.includes('Never create commits, branches, or merges unless the user explicitly asks.'), 'Git authorization guard missing');
  return { skillCount: skills.length };
});

for (const [name, args] of [
  ['OpenSpec schema validation', ['schema', 'validate', 'intent-driven', '--json']],
  ['OpenSpec strict validation (all specs & active changes)', ['validate', '--all', '--strict', '--json', '--no-interactive']],
  ['OpenSpec doctor', ['doctor', '--json']],
]) {
  check(name, () => {
    const result = runCli(args);
    requireThat(result.exitCode === 0 && result.data, JSON.stringify(result));
    if (name.includes('strict')) requireThat(result.data.summary.totals.failed === 0, 'Strict validation failed');
    return result;
  });
}

const revision = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', windowsHide: true });
report.gitBaseRevision = revision.status === 0 ? revision.stdout.trim() : null;
report.inputIdentity = 'Uncommitted working-tree inputs identified by SHA-256; not a new Git commit or runtime test result';
const hashInputs = [
  path.join(root, 'AGENTS.md'),
  path.join(root, 'openspec/config.yaml'),
  path.join(root, 'scripts/check-process.mjs'),
  ...walk(path.join(root, 'Docs'), new Set(['_archive'])).filter(file => file.endsWith('.md')),
  ...walk(path.join(root, 'glossary')).filter(file => file.endsWith('.md')),
  ...walk(path.join(root, 'openspec/schemas')),
  ...walk(path.join(root, 'openspec/specs')),
  ...walk(path.join(root, 'openspec/changes'), new Set(['archive'])),
].filter(file => fs.existsSync(file));
report.inputHashes = [...new Set(hashInputs)].sort().map(file => ({
  path: path.relative(root, file).replaceAll('\\', '/'),
  sha256: createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
}));
report.passed = report.issues.length === 0;
if (values.report) {
  const target = within(repo, path.resolve(repo, values.report));
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(report, null, 2) + '\n');
}
console.log(JSON.stringify({ passed: report.passed, checks: report.checks.length, issues: report.issues }, null, 2));
if (!report.passed) process.exitCode = 1;
