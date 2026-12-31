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
//    ARGS: a --source name must be a source in upstream.json and its path must not be empty.
// 5. UNCOVERED: every file under skills/ and agents/ is an upstream.json "imports" or "own" target;
//    files an import excludes, and files UPSTREAM.md records as written by vstack, need "own".
// 6. SECTION: a section named in quotes right after a link or `<vstack>/` path
//    ([x.md](x.md) "Name", `<vstack>/x.md` ‘Name’) must be a heading or a bold item in that file.
//    On the execution path, README.md, CONTRIBUTING.md, AGENTS.md, docs/agents/ and docs/guide/.
// 7. DRIFT: tables that mirror other files stay in step (v-mode work types and recipes/,
//    v-mode verbatim skill row and upstream.json stage 8 verbatim skills, project-settings
//    section names in delegate.md against the setup.md template). docs/agents/orchestration.md
//    uses template headings once each and keeps every heading not marked "(선택)" (headings
//    inside code fences do not count).
// 8. IMPORT: scripts/ and skills/**/scripts/ use only Node built-ins (`node:*`, ESM .mjs) or
//    relative modules (static, re-export and dynamic imports, across lines), and Python standard
//    modules or sibling modules (read with the ast module).
// 9. UPSTREAM: every adapted import has a "### `<file>`" (or "### `<folder>/SKILL.md`") section
//    under UPSTREAM.md "고친 내용".
// 10. VERSION: an entry of the docs/design.md "변경 이력" section names the exact version in
//    .claude-plugin/plugin.json.
// 11. VERSION-BUMP (warning only): compares the working tree against `git merge-base origin/main HEAD`
//    (scripts/version-bump.mjs) and warns when contract, recipe, or core procedure files changed
//    without bumping their expected version numbers (contract version, recipe `version:`, and/or
//    .claude-plugin/plugin.json `version`). Emits `::warning::` annotations when GITHUB_ACTIONS=true,
//    and prints a skip notice when git or origin/main is unavailable. Never fails the exit code.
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
import { checkVersionBump } from './version-bump.mjs';

const args = process.argv.slice(2);
let root = join(dirname(fileURLToPath(import.meta.url)), '..');
let stage = Infinity;
const sources = new Map();
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--root') root = resolve(args[++i]);
  else if (args[i] === '--stage') stage = Number(args[++i]);
  else if (args[i] === '--source') {
    const [name, dir] = (args[++i] ?? '').split(/=(.*)/s);
    sources.set(name, dir);
  } else throw new Error(`unknown argument: ${args[i]}`);
}

const upstream = loadUpstream(root);
const badSources = [...sources].flatMap(([name, dir]) => [
  ...(Object.hasOwn(upstream.sources, name) ? [] : [`--source ${name}: not a source in upstream.json (known: ${Object.keys(upstream.sources).join(', ')})`]),
  ...(dir?.trim() ? [] : [`--source ${name}: empty path. Write --source ${name}=<dir>`]),
]);
if (badSources.length) {
  for (const b of badSources) console.error(`ARGS         ${b}`);
  process.exit(1);
}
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

// Standard references must resolve (1); with `sections`, a quoted name right after a
// link or `<vstack>/` path must be a section of that file (6). Both use lib.mjs pathRefs.
function checkRefs(file, line, at, inFence, sections) {
  for (const { form, raw, end } of pathRefs(line, { inFence }).standard) {
    if (isUrlOrAnchor(raw)) continue;
    const path = decodeURI(raw.split('#')[0]);
    if (!path || /[<>]/.test(path)) continue;
    const abs = resolve(form === 'vstack' ? root : dirname(file), path);
    judgeTarget(at, abs, form);
    if (!sections || inFence || form === 'refdef' || !path.endsWith('.md')) continue;
    if (!existsSync(abs) || !statSync(abs).isFile()) continue;
    const quoted = line.slice(end).match(/^(?:\s*(?:"[^"]+"|‘[^’]+’)·?)+/);
    if (!quoted) continue;
    for (const q of quoted[0].matchAll(/"([^"]+)"|‘([^’]+)’/g)) {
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
    checkRefs(file, line, at, inFence, true);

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
    checkRefs(file, line, at, inFence, sectionDocs.has(file));
  });
}

// 4. Closure: compare adapted/extracted imports against their sources.
for (const entry of upstream.imports) {
  if (entry.stage > stage || !['adapted', 'extracted'].includes(entry.mode)) continue;
  const srcRoot = sources.get(entry.source);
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

// 5. Every shipped file is accounted for in upstream.json. A file inside an import folder is
// covered by the import unless the import excludes that path, in which case vstack wrote it and
// it needs an "own" entry. The one standing exception is agents/openai.yaml, which vstack adds
// to every skill that disables implicit invocation (ADR 0019, paired by check-manifests.mjs). Files UPSTREAM.md records
// as written by vstack ("vstack이 씀") need an "own" entry too.
const covers = (to, p) => p === to || p.startsWith(to + '/');
const ownCovers = (p) => upstream.own.some((e) => covers(e.to, p));
const VSTACK_ADDED = 'agents/openai.yaml';
for (const dir of ['skills', 'agents']) {
  for (const file of walkFiles(join(root, dir), (p) => !/[\\/]__pycache__[\\/]/.test(p))) {
    const repoPath = rel(root, file);
    if (ownCovers(repoPath)) continue;
    const imp = upstream.imports.find((e) => covers(e.to, repoPath));
    if (!imp) {
      fail('UNCOVERED', repoPath, 'is not in upstream.json "imports" or "own". Add an entry (own for files vstack writes)');
      continue;
    }
    const inImport = repoPath.slice(imp.to.length + 1);
    if ((imp.exclude ?? []).includes(inImport) && inImport !== VSTACK_ADDED) {
      fail('UNCOVERED', repoPath, `is excluded from the ${imp.to} import ("exclude"), so vstack wrote it. Add an "own" entry`);
    }
  }
}

// Section path -> heading line, for the "### `<path>`" sections under UPSTREAM.md "## 고친 내용".
const upstreamMd = join(root, 'UPSTREAM.md');
const editRecords = new Map();
if (existsSync(upstreamMd)) {
  let inEdits = false;
  lines(upstreamMd).forEach((l, idx) => {
    if (/^##\s/.test(l)) inEdits = /^##\s+고친 내용\s*$/.test(l);
    const h = inEdits && l.match(/^###\s+`([^`]+)`(.*)$/);
    if (h) editRecords.set(h[1], { n: idx + 1, rest: h[2] });
  });
}
for (const [path, { n, rest }] of editRecords) {
  if (/vstack이 (?:새로 )?씀/.test(rest) && !ownCovers(path)) {
    fail('UNCOVERED', `UPSTREAM.md:${n}`, `${path} is recorded as written by vstack but has no "own" entry in upstream.json. Add one`);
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

  // This project's settings: every heading is a template heading, at most once, and every
  // template heading without "(선택)" is present.
  const orch = join(root, 'docs/agents/orchestration.md');
  if (existsSync(orch)) {
    const orchRel = rel(root, orch);
    const seen = new Map();
    scan(orch, (line, n, inFence) => {
      const h = !inFence && line.match(/^##\s+(.+?)\s*$/);
      if (!h) return;
      if (!known.has(h[1])) fail('DRIFT', `${orchRel}:${n}`, `section "${h[1]}" is not a "## " heading in the ${setupRel} template. vstack reads settings by section name: rename it back`);
      if (seen.has(h[1])) fail('DRIFT', `${orchRel}:${n}`, `section "${h[1]}" appears again (first at line ${seen.get(h[1])}). Merge the two sections`);
      else seen.set(h[1], n);
    });
    for (const h of known) {
      if (!/\(선택\)$/.test(h) && !seen.has(h)) fail('DRIFT', orchRel, `required section "## ${h}" (${setupRel} template) is missing. Add it back; only "(선택)" sections may be left out`);
    }
  }
}

// 8. Scripts use only built-in and local modules.

// JavaScript with comments, string, template and regex literals blanked to spaces (same length),
// so module specifiers can be found across line breaks without reading code inside literals.
// Quote and backtick characters stay. Returns the blanked text and, by start offset, the quoted
// strings and the templates without ${}.
// A "/" starts a regex after an operator, a keyword, or the ")" that closes an if/while/for/with
// condition; elsewhere it divides.
function blankJs(src) {
  const out = src.split('');
  const strings = new Map();
  const blank = (a, b) => { for (let k = a; k < b && k < src.length; k++) if (src[k] !== '\n') out[k] = ' '; };
  const stack = [{ template: false, depth: 0 }];
  const parens = [];
  let prev = '';
  let i = 0;
  while (i < src.length) {
    const top = stack[stack.length - 1];
    const c = src[i];
    if (top.template) {
      const start = i;
      while (i < src.length && src[i] !== '`' && !(src[i] === '$' && src[i + 1] === '{')) i += src[i] === '\\' ? 2 : 1;
      if (src[i] === '`') {
        if (top.plain) strings.set(top.start, src.slice(top.start + 1, i));
        blank(start, i);
        i++;
        stack.pop();
        prev = 'x';
      } else {
        top.plain = false;
        blank(start, i + 2);
        i += 2;
        stack.push({ template: false, depth: 0, inTemplate: true });
        prev = '(';
      }
      continue;
    }
    if (c === '/' && src[i + 1] === '/') { const e = src.indexOf('\n', i); blank(i, e < 0 ? src.length : e); i = e < 0 ? src.length : e; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); const end = e < 0 ? src.length : e + 2; blank(i, end); i = end; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1;
      let value = '';
      while (j < src.length && src[j] !== c && src[j] !== '\n') { if (src[j] === '\\') { value += src[j + 1]; j += 2; } else value += src[j++]; }
      strings.set(i, value);
      blank(i + 1, j);
      i = j + 1;
      prev = 'x';
      continue;
    }
    if (c === '`') { stack.push({ template: true, start: i, plain: true }); i++; continue; }
    if (c === '/' && (/^[(,=:[!&|?{};+\-*%<>~^]?$/.test(prev) || /\b(?:return|typeof|case|do|else|in|of|new|delete|void|throw|yield|await)$/.test(src.slice(Math.max(0, i - 12), i).trimEnd()))) {
      let j = i + 1;
      let cls = false;
      while (j < src.length && src[j] !== '\n' && (cls || src[j] !== '/')) { if (src[j] === '\\') j++; else if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; j++; }
      j++;
      while (/[a-z]/i.test(src[j] ?? '')) j++;
      blank(i, j);
      i = j;
      prev = 'x';
      continue;
    }
    if (c === '{') top.depth++;
    if (c === '}') {
      if (top.depth === 0 && top.inTemplate) { out[i] = ' '; i++; stack.pop(); continue; }
      top.depth--;
    }
    if (c === '(') parens.push(/(?<![\w$.])(?:if|while|for(?:\s+await)?|with)\s*$/.test(src.slice(Math.max(0, i - 16), i)));
    if (c === ')' && parens.pop()) { prev = '('; i++; continue; }
    if (!/\s/.test(c)) prev = /[\w$]/.test(c) ? 'x' : c;
    i++;
  }
  return { code: out.join(''), strings };
}

const lineAt = (text, offset) => text.slice(0, offset).split('\n').length;
const ESM_SPECIFIERS = [
  /(?<![\w$.])import\s*(?:[\w$*{}\s,]*?\bfrom\s*)?(?=['"])/g,
  /(?<![\w$.])export\s*[\w$*{}\s,]*?\bfrom\s*(?=['"])/g,
  /(?<![\w$.])import\s*\(\s*(?=['"`])/g,
];

const scriptFiles = [
  ...walkFiles(join(root, 'scripts')),
  ...walkFiles(join(root, 'skills'), (p) => /[\\/]scripts[\\/]/.test(p) && !/[\\/]__pycache__[\\/]/.test(p)),
];
const pythonFiles = [];
for (const file of scriptFiles) {
  const repoPath = rel(root, file);
  if (/\.(?:js|cjs|ts)$/.test(file)) {
    fail('IMPORT', repoPath, 'Node scripts are ESM .mjs files. Rename it to .mjs and use import');
  } else if (file.endsWith('.mjs')) {
    const src = read(file);
    const { code, strings } = blankJs(src);
    for (const re of ESM_SPECIFIERS) {
      for (const m of code.matchAll(re)) {
        const at = m.index + m[0].length;
        const spec = strings.get(at);
        if (spec === undefined || spec.startsWith('node:') || spec.startsWith('.')) continue;
        fail('IMPORT', `${repoPath}:${lineAt(src, at)}`, `"${spec}" is not a Node built-in. Use node:${spec} if it is one, else drop the npm dependency`);
      }
    }
    for (const m of code.matchAll(/(?<![\w$.])require\s*\(/g)) {
      fail('IMPORT', `${repoPath}:${lineAt(src, m.index)}`, 'require() is CommonJS. Use import from node:* or a relative path');
    }
  } else if (file.endsWith('.py')) {
    pythonFiles.push(file);
  }
}

// Python imports read with the ast module. Standard modules come from sys.stdlib_module_names
// (3.10+); older Pythons fall back to built-in modules and find_spec origins under the stdlib
// paths or <base_prefix>/DLLs (Windows extension modules such as select), not site-packages.
const PY_IMPORTS = String.raw`
import ast, importlib.util, json, os, sys, sysconfig
names = getattr(sys, 'stdlib_module_names', None)
paths = sysconfig.get_paths()
roots = [os.path.normcase(os.path.realpath(p)) for p in (paths.get('stdlib'), paths.get('platstdlib'), os.path.join(sys.base_prefix, 'DLLs')) if p]
def is_std(top):
    if names is not None:
        return top in names
    if top in sys.builtin_module_names:
        return True
    try:
        spec = importlib.util.find_spec(top)
    except (ImportError, ValueError):
        return False
    if spec is None:
        return False
    if spec.origin in ('built-in', 'frozen'):
        return True
    where = os.path.normcase(os.path.realpath(spec.origin or (list(spec.submodule_search_locations or []) or [''])[0]))
    if 'site-packages' in where or 'dist-packages' in where:
        return False
    return any(where.startswith(r + os.sep) for r in roots)
found = []
for path in sys.argv[1:]:
    here = os.path.dirname(path)
    try:
        with open(path, encoding='utf-8') as f:
            tree = ast.parse(f.read(), filename=path)
    except SyntaxError as e:
        found.append({'file': path, 'line': e.lineno or 0, 'error': e.msg})
        continue
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            mods = [a.name for a in node.names]
        elif isinstance(node, ast.ImportFrom) and not node.level:
            mods = [node.module or '']
        else:
            continue
        for mod in mods:
            top = mod.split('.')[0]
            if not top or os.path.exists(os.path.join(here, top + '.py')) or os.path.isdir(os.path.join(here, top)) or is_std(top):
                continue
            found.append({'file': path, 'line': node.lineno, 'module': mod})
print(json.dumps({'fallback': names is None, 'found': found}))
`;
let pythonFallback = false;
if (pythonFiles.length) {
  const py = process.env.PYTHON || 'python';
  let report = null;
  try {
    report = JSON.parse(execFileSync(py, ['-I', '-c', PY_IMPORTS, ...pythonFiles], { encoding: 'utf8' }));
  } catch (e) {
    fail('IMPORT', py, `cannot read Python imports (${e.message.split('\n')[0]}). Put Python 3 on PATH or set PYTHON=<path>`);
  }
  pythonFallback = !!report?.fallback;
  for (const f of report?.found ?? []) {
    const at = `${rel(root, f.file)}:${f.line}`;
    if (f.error) fail('IMPORT', at, `cannot parse (${f.error}). Fix the syntax so imports can be checked`);
    else fail('IMPORT', at, `"${f.module}" is not in the Python standard library. Use the standard library (scripts run with python -I)`);
  }
}

// 9. Adapted copies keep a record in UPSTREAM.md "고친 내용": a section for the file itself, or
// for the folder's SKILL.md when the import is a skill folder.
for (const entry of upstream.imports) {
  if (entry.mode !== 'adapted') continue;
  const want = entry.to.endsWith('.md') ? [entry.to] : [entry.to, `${entry.to}/SKILL.md`];
  if (!want.some((p) => editRecords.has(p))) {
    fail('UPSTREAM', entry.to, `has no "### \`${want[want.length - 1]}\`" section in UPSTREAM.md "고친 내용". Add one that records the local edits`);
  }
}

// 10. The current version has a change-history entry.
const version = JSON.parse(read(join(root, '.claude-plugin/plugin.json'))).version;
const design = join(root, 'docs/design.md');
// Only list items (and their indented continuation lines) inside the last "## 변경 이력", up to
// the next # or ## heading, count.
const designText = [];
if (existsSync(design)) scan(design, (line, n, inFence) => { if (!inFence) designText.push({ line, n }); });
const historyAt = designText.findLastIndex(({ line }) => /^##\s+변경 이력\s*$/.test(line));
if (historyAt < 0) fail('VERSION', 'docs/design.md', 'has no "## 변경 이력" section. Restore it');
else {
  const tokens = [];
  let inItem = false;
  for (const { line } of designText.slice(historyAt + 1)) {
    if (/^#{1,2}\s/.test(line)) break;
    inItem = /^\s{0,3}[-*+]\s/.test(line) || (inItem && /^\s+\S/.test(line));
    if (inItem) tokens.push(...(line.match(/(?<![\w.+-])\d+\.\d+\.\d+(?:[-+][\w.-]*\w)?(?![\w+-]|\.\w)/g) ?? []));
  }
  if (!tokens.includes(version)) {
    fail('VERSION', `docs/design.md:${designText[historyAt].n}`, `the "변경 이력" entries do not mention ${version} (.claude-plugin/plugin.json). Add an entry for this version`);
  }
}

// 11. Version bump warning: compare the working tree against git merge-base origin/main HEAD.
const versionBump = checkVersionBump(root);
const warnings = versionBump.warnings;

for (const p of later) console.log(`planned      ${p.at} -> ${p.target} (stage ${p.stage})`);
if (pythonFallback) console.log('python       no sys.stdlib_module_names (Python < 3.10): standard modules judged by their install path');
const skippedSources = [...new Set(skipped.map((s) => s.source))];
if (skipped.length) {
  console.log(`closure      skipped ${skipped.length} adapted/extracted entries: pass ${skippedSources.map((s) => `--source ${s}=<dir>`).join(' ')} to check them`);
}
if (versionBump.skipped) {
  console.log(`version-bump skipped (${versionBump.reason})`);
}
const escapeGha = (s) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
for (const w of warnings) {
  console.log(`WARN         ${w.message}`);
  if (process.env.GITHUB_ACTIONS === 'true') {
    console.log(`::warning::${escapeGha(w.message)}`);
  }
}
for (const f of failures) console.error(`${f.kind.padEnd(12)} ${f.at} ${f.detail}`);
console.log(`checked ${checked} paths: ${failures.length} failures, ${warnings.length} warnings, ${later.length} planned for a later stage, ${skipped.length} closure checks skipped.`);
process.exit(failures.length ? 1 : 0);
