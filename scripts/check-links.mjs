#!/usr/bin/env node
// Checks the execution path of vstack and the structure its documents rely on.
// Execution path: every markdown file under skills/ except verbatim imports (their mentions
// are source references, see reference-policy.md).
//
// 1. BROKEN: standard path references must resolve:
//      [text](path), [text](path "title"), [text](<path>), [id]: path   (against the file's folder)
//      `<vstack>/path`                                                   (against the plugin root)
//    On the execution path, and in README.md, CONTRIBUTING.md, AGENTS.md and docs/**.md.
// 2. NONSTANDARD: an inline code path (`scripts/x.sh`) on the execution path that resolves,
//    from the file's folder, to a vstack file that exists (or is a planned file target)
//    must be rewritten as a link or a <vstack>/ path. Inline paths that do not resolve
//    inside vstack are taken as paths in the target project and are not checked.
// 3. SKILL / TOOL: skill references on the execution path must name a skill vstack ships, and
//    tool-specific invocation phrases ("Skill tool") are not allowed.
// 4. CLOSURE / NOT CARRIED (with --source): every file an adapted or extracted source file points
//    to must have been carried into vstack, or be listed in the entry's "dropped". Entries whose
//    source is not given are listed as skipped. Moved entries are not compared.
// 5. UNCOVERED: every file under skills/ and agents/ is an upstream.json "imports" or "own" target.
// 6. SECTION: a section named in quotes right after a link or `<vstack>/` path
//    ([x.md](x.md) "Name", `<vstack>/x.md` ‘Name’) must be a heading or a bold item in that file.
//    On the execution path, README.md, CONTRIBUTING.md, AGENTS.md, docs/agents/ and docs/guide/.
// 7. DRIFT: tables that mirror other files stay in step (v-mode work types and recipes/,
//    v-mode verbatim skill row and upstream.json stage 8 verbatim skills, project-settings
//    section names in delegate.md and docs/agents/orchestration.md against the setup.md template).
// 8. IMPORT: scripts/ and skills/**/scripts/ use only Node built-ins (`node:*`, ESM .mjs) or
//    relative modules, and Python standard modules or sibling modules.
// 9. UPSTREAM: every adapted import has a "### `<path>`" section in UPSTREAM.md.
// 10. VERSION: docs/design.md "변경 이력" mentions the version in .claude-plugin/plugin.json.
//
// Skipped: URLs, #anchors, paths that still hold a <placeholder>.
// Usage: node scripts/check-links.mjs [--root <dir>] [--stage <n>] [--source <name>=<dir> ...]
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import {
  loadUpstream, walkMarkdown, walkFiles, rel, importFor, plannedTargets, plannedSkillNames,
  pathRefs, skillRefs, isUrlOrAnchor,
} from './lib.mjs';

const args = process.argv.slice(2);
let root = join(dirname(fileURLToPath(import.meta.url)), '..');
let stage = Infinity;
const sources = {};
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--root') root = resolve(args[++i]);
  else if (args[i] === '--stage') stage = Number(args[++i]);
  else if (args[i] === '--source') {
    const [name, dir] = args[++i].split(/=(.*)/s);
    sources[name] = dir;
  } else throw new Error(`unknown argument: ${args[i]}`);
}

const upstream = loadUpstream(root);
const planned = plannedTargets(upstream);
const shipped = plannedSkillNames(upstream);
const runtimeCommands = new Set(upstream.runtime_commands?.names ?? []);
const userCommands = new Set(upstream.user_commands?.names ?? []);
const failures = [];
const later = [];
const skipped = [];
let checked = 0;

const fail = (kind, at, detail) => failures.push({ kind, at, detail });
const read = (p) => readFileSync(p, 'utf8');
const lines = (p) => read(p).split(/\r?\n/);

function planFor(target) {
  return planned.find((p) => target === p.to || target.startsWith(p.to + '/'));
}

function judgeTarget(at, abs, form) {
  checked++;
  const target = rel(root, abs).replace(/\/$/, '');
  if (existsSync(abs)) return;
  const plan = planFor(target);
  if (plan && plan.stage > stage) later.push({ at, target, stage: plan.stage });
  else fail('BROKEN', at, `${target} (${form}) does not exist. Fix the path or restore the file`);
}

// Lines outside fenced code blocks, with their 1-based numbers and fence state.
function scan(file, visit) {
  let fence = null;
  lines(file).forEach((line, idx) => {
    const fm = line.match(/^\s*(`{3,}|~{3,})/);
    if (fm) {
      if (!fence) fence = fm[1];
      else if (fm[1][0] === fence[0] && fm[1].length >= fence.length) fence = null;
      return;
    }
    visit(line, idx + 1, !!fence);
  });
}

function checkStandardLinks(file, line, at, inFence) {
  for (const { form, raw } of pathRefs(line, { inFence }).standard) {
    if (isUrlOrAnchor(raw)) continue;
    const path = decodeURI(raw.split('#')[0]);
    if (!path || /[<>]/.test(path)) continue;
    judgeTarget(at, resolve(form === 'vstack' ? root : dirname(file), path), form);
  }
}

// Headings and bold items a quoted section name may point at.
const anchorCache = new Map();
function anchorsOf(file) {
  if (!anchorCache.has(file)) {
    const text = read(file);
    const clean = (s) => s.replace(/`/g, '').trim();
    const headings = [...text.matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)]
      .flatMap((m) => [clean(m[1]), clean(m[1]).replace(/^\d+(?:\.\d+)*\.?\s+/, '')]);
    const bold = [...text.matchAll(/\*\*([^*\n]+)\*\*/g)].map((m) => clean(m[1]));
    const cells = [...text.matchAll(/^\|\s*([^|\n]+?)\s*\|/gm)].map((m) => clean(m[1]));
    anchorCache.set(file, [...headings, ...bold, ...cells]);
  }
  return anchorCache.get(file);
}

function namesSection(file, name) {
  return anchorsOf(file).some((a) => a === name || (a.startsWith(name) && /^[\s.:(]/.test(a.slice(name.length))));
}

const SECTION_REF = /(?:\]\(([^)\s]+\.md)\)|`<vstack>\/([^`\s]+\.md)`)((?:\s*(?:"[^"\n]+"|‘[^’\n]+’)·?)+)/g;
function checkSectionRefs(file, line, at) {
  for (const m of line.matchAll(SECTION_REF)) {
    const raw = m[1] ?? m[2];
    if (isUrlOrAnchor(raw) || /[<>]/.test(raw)) continue;
    const abs = m[1] ? resolve(dirname(file), decodeURI(raw.split('#')[0])) : resolve(root, raw);
    if (!existsSync(abs) || !statSync(abs).isFile()) continue;
    for (const q of m[3].matchAll(/"([^"\n]+)"|‘([^’\n]+)’/g)) {
      const name = (q[1] ?? q[2]).replace(/`/g, '').trim();
      if (!namesSection(abs, name)) {
        fail('SECTION', at, `"${name}" is not a heading or bold item in ${rel(root, abs)}. Use the current section name or link another file`);
      }
    }
  }
}

// 1-3, 6 on the execution path.
for (const file of walkMarkdown(join(root, 'skills'))) {
  const repoPath = rel(root, file);
  const imp = importFor(upstream, repoPath);
  if (imp && imp.mode === 'verbatim') continue;
  if (imp && imp.stage > stage) continue;

  scan(file, (line, n, inFence) => {
    const at = `${repoPath}:${n}`;
    checkStandardLinks(file, line, at, inFence);
    if (!inFence) checkSectionRefs(file, line, at);

    for (const { raw } of pathRefs(line, { inFence }).inline) {
      if (/[<>]/.test(raw)) continue;
      const abs = resolve(dirname(file), raw);
      const target = rel(root, abs);
      if (target.startsWith('..')) continue;
      if (existsSync(abs) || planned.some((p) => p.to === target)) {
        fail('NONSTANDARD', at, `\`${raw}\` points inside vstack. Write it as [..](${raw}) or \`<vstack>/${target}\``);
      }
    }

    const { names, tool } = skillRefs(line);
    for (const { name } of names) {
      const local = name.startsWith('vstack:') ? name.slice('vstack:'.length) : name;
      if (!shipped.has(local) && !shipped.has(`principle-${local}`) && !runtimeCommands.has(name) && !userCommands.has(name)) {
        fail('SKILL', at, `\`${name}\` is not a vstack skill. Name a shipped skill or add the command to upstream.json "user_commands"`);
      }
    }
    if (tool) fail('TOOL', at, 'tool-specific invocation ("Skill tool"). Write "read <path> and follow it"');
  });
}

// 1 and 6 in the documents around the execution path.
const docFiles = ['README.md', 'CONTRIBUTING.md', 'AGENTS.md'].map((p) => join(root, p)).filter(existsSync);
const sectionDocs = new Set(docFiles);
for (const dir of ['docs/agents', 'docs/guide']) for (const f of walkMarkdown(join(root, dir))) sectionDocs.add(f);
for (const file of [...docFiles, ...walkMarkdown(join(root, 'docs'))]) {
  const repoPath = rel(root, file);
  scan(file, (line, n, inFence) => {
    const at = `${repoPath}:${n}`;
    checkStandardLinks(file, line, at, inFence);
    if (!inFence && sectionDocs.has(file)) checkSectionRefs(file, line, at);
  });
}

// 4. Closure: compare adapted/extracted imports against their sources.
for (const entry of upstream.imports) {
  if (entry.stage > stage || !['adapted', 'extracted'].includes(entry.mode)) continue;
  const srcRoot = sources[entry.source];
  if (!srcRoot) {
    skipped.push({ at: entry.to, source: entry.source });
    continue;
  }
  const base = join(srcRoot, upstream.sources[entry.source].path, entry.from);
  if (!existsSync(base)) {
    fail('CLOSURE', entry.to, `source not found: ${base}. Check the --source ${entry.source}=<dir> path and upstream.json "from"`);
    continue;
  }
  const isFile = statSync(base).isFile();
  const srcDir = isFile ? dirname(base) : base;
  const dropped = new Set((entry.dropped ?? []).map((d) => d.path));
  const excluded = new Set(entry.exclude ?? []);
  for (const file of isFile ? [base] : walkMarkdown(base)) {
    lines(file).forEach((line, idx) => {
      const { standard, inline } = pathRefs(line, { inFence: false });
      for (const { raw } of [...standard, ...inline]) {
        if (isUrlOrAnchor(raw) || /[<>]/.test(raw)) continue;
        const abs = resolve(dirname(file), raw.split('#')[0]);
        const inSrc = rel(srcDir, abs);
        if (inSrc.startsWith('..') || !existsSync(abs) || !statSync(abs).isFile()) continue;
        if (isFile && abs === base) continue;
        if (dropped.has(inSrc) || excluded.has(inSrc)) continue;
        const dest = isFile ? null : join(root, entry.to, inSrc);
        if (!dest || !existsSync(dest)) {
          fail('NOT CARRIED', `${entry.source}:${rel(srcDir, file)}:${idx + 1}`,
            `${inSrc} is referenced in the source but not in ${entry.to} and not listed in "dropped"`);
        }
      }
    });
  }
}

// 5. Every shipped file is accounted for in upstream.json.
const targets = [...upstream.imports, ...upstream.own].map((e) => e.to);
for (const dir of ['skills', 'agents']) {
  for (const file of walkFiles(join(root, dir), (p) => !/[\\/]__pycache__[\\/]/.test(p))) {
    const repoPath = rel(root, file);
    if (!targets.some((t) => repoPath === t || repoPath.startsWith(t + '/'))) {
      fail('UNCOVERED', repoPath, 'is not in upstream.json "imports" or "own". Add an entry (own for files vstack writes)');
    }
  }
}

// 7. Tables that mirror other files.
function sectionLines(file, startRe, endRe) {
  const all = lines(file);
  const start = all.findIndex((l) => startRe.test(l));
  if (start < 0) return null;
  const out = [];
  for (let i = start + 1; i < all.length && !endRe.test(all[i]); i++) out.push({ text: all[i], n: i + 1 });
  return { start: start + 1, lines: out };
}

function tableFirstCells(section) {
  return section.lines
    .filter(({ text }) => /^\|/.test(text) && !/^\|\s*-/.test(text))
    .slice(1)
    .map(({ text, n }) => ({ name: text.split('|')[1].trim(), n }));
}

const vmode = join(root, 'skills/v-mode/SKILL.md');
const vmodeRel = rel(root, vmode);
if (existsSync(vmode)) {
  const types = sectionLines(vmode, /^###\s+2\.\s*작업 유형과 레시피/, /^#{1,3}\s/);
  if (!types) fail('DRIFT', vmodeRel, 'has no "### 2. 작업 유형과 레시피" section. Restore it or update scripts/check-links.mjs');
  else {
    const listed = new Set(types.lines.flatMap(({ text }) => [...text.matchAll(/\]\(recipes\/([^)/]+\.md)\)/g)].map((m) => m[1])));
    const recipesDir = join(root, 'skills/v-mode/recipes');
    const present = readdirSync(recipesDir).filter((n) => n.endsWith('.md') && n !== 'FORMAT.md');
    for (const r of present) {
      if (!listed.has(r)) fail('DRIFT', `${vmodeRel}:${types.start}`, `recipes/${r} has no row in the "2. 작업 유형과 레시피" table. Add a row or delete the recipe`);
    }
    for (const r of listed) {
      if (!present.includes(r)) fail('DRIFT', `${vmodeRel}:${types.start}`, `the "2. 작업 유형과 레시피" table links recipes/${r}, which is not a recipe file. Remove the row or add the recipe`);
    }
  }

  const all = lines(vmode);
  const rowIdx = all.findIndex((l) => /^\|\s*원문 스킬/.test(l));
  const expected = new Set(upstream.imports.filter((e) => e.mode === 'verbatim' && e.stage === 8).map((e) => basename(e.to)));
  if (rowIdx < 0) fail('DRIFT', vmodeRel, 'has no "| 원문 스킬" row in "그 밖의 요청". Restore it or update scripts/check-links.mjs');
  else {
    const cell = all[rowIdx].split('|')[1];
    const named = new Set([...cell.matchAll(/`\/?(?:vstack:)?([a-z][a-z0-9-]*)`/g)].map((m) => m[1]));
    for (const s of expected) if (!named.has(s)) fail('DRIFT', `${vmodeRel}:${rowIdx + 1}`, `verbatim skill \`${s}\` (upstream.json stage 8) is missing from the "원문 스킬" row. Add it`);
    for (const s of named) if (!expected.has(s)) fail('DRIFT', `${vmodeRel}:${rowIdx + 1}`, `\`${s}\` in the "원문 스킬" row is not a stage 8 verbatim import in upstream.json. Remove it or fix upstream.json`);
  }
}

const setup = join(root, 'skills/orchestrate-issues/setup.md');
const template = existsSync(setup) ? sectionLines(setup, /^# 프로젝트 설정\s*$/, /^\s*```\s*$/) : null;
if (!template) fail('DRIFT', rel(root, setup), 'has no "# 프로젝트 설정" template block. Restore it or update scripts/check-links.mjs');
else {
  const known = new Set(template.lines.map(({ text }) => text.match(/^##\s+(.+?)\s*$/)?.[1]).filter(Boolean));
  const bare = new Set([...known].map((h) => h.replace(/\s*\(선택\)$/, '')));
  const setupRel = rel(root, setup);

  const delegate = join(root, 'skills/v-mode/delegate.md');
  const delegateRel = rel(root, delegate);
  const settings = existsSync(delegate) ? sectionLines(delegate, /^###\s+프로젝트 설정\s*$/, /^#{1,3}\s/) : null;
  if (!settings) fail('DRIFT', delegateRel, 'has no "### 프로젝트 설정" section. Restore it or update scripts/check-links.mjs');
  else {
    for (const { name, n } of tableFirstCells(settings)) {
      if (!known.has(name)) fail('DRIFT', `${delegateRel}:${n}`, `section "${name}" is not a "## " heading in the ${setupRel} template. Use the template's name`);
    }
    for (const { text, n } of settings.lines) {
      const list = text.match(/지휘에만 쓰는 절\(([^)]+)\)/);
      if (!list) continue;
      for (const name of list[1].split(/,\s*/)) {
        if (!bare.has(name.trim())) fail('DRIFT', `${delegateRel}:${n}`, `section "${name.trim()}" is not a "## " heading in the ${setupRel} template. Use the template's name`);
      }
    }
  }

  const orch = join(root, 'docs/agents/orchestration.md');
  if (existsSync(orch)) {
    lines(orch).forEach((line, idx) => {
      const h = line.match(/^##\s+(.+?)\s*$/);
      if (h && !known.has(h[1])) fail('DRIFT', `${rel(root, orch)}:${idx + 1}`, `section "${h[1]}" is not a "## " heading in the ${setupRel} template. vstack reads settings by section name: rename it back`);
    });
  }
}

// 8. Scripts use only built-in and local modules.
let pythonStdlib = null;
function stdlib() {
  if (pythonStdlib) return pythonStdlib;
  const py = process.env.PYTHON || 'python';
  try {
    const out = execFileSync(py, ['-I', '-c', 'import sys; print("\\n".join(sys.stdlib_module_names))'], { encoding: 'utf8' });
    pythonStdlib = new Set(out.split(/\r?\n/).filter(Boolean));
  } catch {
    pythonStdlib = new Set();
    fail('IMPORT', py, 'cannot list Python standard modules. Put Python 3.10+ on PATH or set PYTHON=<path>');
  }
  return pythonStdlib;
}

const scriptFiles = [
  ...walkFiles(join(root, 'scripts')),
  ...walkFiles(join(root, 'skills'), (p) => /[\\/]scripts[\\/]/.test(p) && !/[\\/]__pycache__[\\/]/.test(p)),
];
for (const file of scriptFiles) {
  const repoPath = rel(root, file);
  if (/\.(?:js|cjs|ts)$/.test(file)) {
    fail('IMPORT', repoPath, 'Node scripts are ESM .mjs files. Rename it to .mjs and use import');
    continue;
  }
  if (file.endsWith('.mjs')) {
    lines(file).forEach((line, idx) => {
      if (/^\s*(?:\/\/|\*)/.test(line)) return;
      const specs = [
        ...line.matchAll(/^\s*(?:import|export)\b[^'"]*?\bfrom\s*['"]([^'"]+)['"]/g),
        ...line.matchAll(/^\s*import\s*['"]([^'"]+)['"]/g),
        ...line.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g),
      ].map((m) => m[1]);
      if (/\brequire\(\s*['"]/.test(line)) fail('IMPORT', `${repoPath}:${idx + 1}`, 'require() is CommonJS. Use import from node:* or a relative path');
      for (const spec of specs) {
        if (!spec.startsWith('node:') && !spec.startsWith('.')) {
          fail('IMPORT', `${repoPath}:${idx + 1}`, `"${spec}" is not a Node built-in. Use node:${spec.replace(/^node:/, '')} if it is one, else drop the npm dependency`);
        }
      }
    });
  } else if (file.endsWith('.py')) {
    const siblings = new Set(readdirSync(dirname(file)).filter((n) => n.endsWith('.py')).map((n) => n.slice(0, -3)));
    lines(file).forEach((line, idx) => {
      const imp = line.match(/^\s*import\s+([\w.]+(?:\s+as\s+\w+)?(?:\s*,\s*[\w.]+(?:\s+as\s+\w+)?)*)\s*(?:#.*)?$/);
      const from = line.match(/^\s*from\s+([\w.]+)\s+import\b/);
      const mods = imp ? imp[1].split(',').map((s) => s.trim().split(/\s+/)[0]) : from ? [from[1]] : [];
      for (const mod of mods) {
        const top = mod.split('.')[0];
        if (!top || siblings.has(top) || stdlib().has(top)) continue;
        fail('IMPORT', `${repoPath}:${idx + 1}`, `"${mod}" is not in the Python standard library. Use the standard library (scripts run with python -I)`);
      }
    });
  }
}

// 9. Adapted copies keep a record in UPSTREAM.md.
const upstreamMd = join(root, 'UPSTREAM.md');
const recorded = existsSync(upstreamMd)
  ? lines(upstreamMd).map((l) => l.match(/^###\s+`([^`]+)`/)?.[1]).filter(Boolean)
  : [];
for (const entry of upstream.imports) {
  if (entry.mode !== 'adapted') continue;
  if (!recorded.some((p) => p === entry.to || p.startsWith(entry.to + '/'))) {
    fail('UPSTREAM', entry.to, `has no "### \`${entry.to}...\`" section in UPSTREAM.md "고친 내용". Add one that records the local edits`);
  }
}

// 10. The current version has a change-history entry.
const version = JSON.parse(read(join(root, '.claude-plugin/plugin.json'))).version;
const design = join(root, 'docs/design.md');
const designLines = existsSync(design) ? lines(design) : [];
const historyAt = designLines.findLastIndex((l) => /^##\s+변경 이력\s*$/.test(l));
if (historyAt < 0) fail('VERSION', 'docs/design.md', 'has no "## 변경 이력" section. Restore it');
else {
  const history = designLines.slice(historyAt + 1).join('\n');
  const escaped = version.replace(/\./g, '\\.');
  if (!new RegExp(`(?<![\\d.])${escaped}(?![\\d])`).test(history)) {
    fail('VERSION', `docs/design.md:${historyAt + 1}`, `"변경 이력" does not mention ${version} (.claude-plugin/plugin.json). Add an entry for this version`);
  }
}

for (const p of later) console.log(`planned      ${p.at} -> ${p.target} (stage ${p.stage})`);
const skippedSources = [...new Set(skipped.map((s) => s.source))];
if (skipped.length) {
  console.log(`closure      skipped ${skipped.length} adapted/extracted entries: pass ${skippedSources.map((s) => `--source ${s}=<dir>`).join(' ')} to check them`);
}
for (const f of failures) console.error(`${f.kind.padEnd(12)} ${f.at} ${f.detail}`);
console.log(`checked ${checked} paths: ${failures.length} failures, ${later.length} planned for a later stage, ${skipped.length} closure checks skipped.`);
process.exit(failures.length ? 1 : 0);
