#!/usr/bin/env node
// Keeps the plugin installable in Claude Code, Codex CLI and Antigravity CLI from one repository
// (docs/adr/0019-one-plugin-three-tools.md).
//
// 1. Root plugin.json (read by Codex as the portable manifest and by Antigravity) must carry the
//    same name, version and description as .claude-plugin/plugin.json, which is the source of truth.
//    It may only use fields both tools accept.
// 2. Every skill not in IMPLICIT_INVOCATION_ALLOWED must set `disable-model-invocation: true` in
//    SKILL.md frontmatter and `allow_implicit_invocation: false` in agents/openai.yaml.
//    Allowlisted skills may omit both, but any mismatch between SKILL.md and agents/openai.yaml fails.
// 3. Every skill folder name must match the `name:` field in its SKILL.md frontmatter.
// 4. Every SKILL.md stays at or under SKILL_MAX_BYTES. Linked execution docs under skills/ over
//    LINKED_DOC_WARN_BYTES emit a warning without failing the exit code.
// 5. A `tools:` line in agents/*.md is a YAML flow list (`[Read, Grep]`). Antigravity rejects the
//    comma-separated string form; Claude Code takes both.
//
// Usage: node scripts/check-manifests.mjs [--write] [--root <dir>]
import { readFileSync, writeFileSync, readdirSync, existsSync, realpathSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { walkMarkdown, rel } from './lib.mjs';

export const SKILL_MAX_BYTES = 20000;
export const LINKED_DOC_WARN_BYTES = 40000;
export const IMPLICIT_INVOCATION_ALLOWED = new Set(['check-limits']);

function parseFrontmatter(text) {
  const clean = text.startsWith('\uFEFF') ? text.slice(1) : text;
  const match = clean.match(/^---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n|$)/);
  return match ? (match[1] ?? '').replace(/\r\n/g, '\n') : null;
}

function parseFrontmatterName(frontmatter) {
  const match = frontmatter.match(/^name:[ \t]*(.*)$/m);
  if (!match) return { present: false, value: '' };
  let value = match[1].trim();
  if (
    value.length >= 2
    && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1);
  }
  return { present: true, value };
}

function sortByPath(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function escapeGha(text) {
  return text.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
}

export function checkManifests(root, { write = false } = {}) {
  const failures = [];
  const warnings = [];

  const source = JSON.parse(readFileSync(join(root, '.claude-plugin/plugin.json'), 'utf8'));
  const expected = {
    name: source.name,
    version: source.version,
    description: source.description,
    homepage: source.repository,
    repository: source.repository,
    license: source.license,
    keywords: source.keywords,
  };
  const allowed = new Set(Object.keys(expected));
  const portablePath = join(root, 'plugin.json');
  if (write) writeFileSync(portablePath, JSON.stringify(expected, null, 2) + '\n');
  if (!existsSync(portablePath)) {
    failures.push('plugin.json is missing (run with --write)');
  } else {
    const portable = JSON.parse(readFileSync(portablePath, 'utf8'));
    for (const key of Object.keys(portable)) {
      if (!allowed.has(key)) failures.push(`plugin.json: field "${key}" is not shared by Codex and Antigravity`);
    }
    for (const [key, value] of Object.entries(expected)) {
      if (JSON.stringify(portable[key]) !== JSON.stringify(value)) {
        failures.push(`plugin.json: ${key} is ${JSON.stringify(portable[key])}, .claude-plugin/plugin.json gives ${JSON.stringify(value)} (run with --write)`);
      }
    }
  }

  const skillsDir = join(root, 'skills');
  let explicitOnly = 0;
  if (!existsSync(skillsDir)) {
    failures.push('skills/ directory is missing');
  } else {
    const entries = readdirSync(skillsDir, { withFileTypes: true })
      .sort((a, b) => sortByPath(a.name, b.name));

    for (const entry of entries) {
      const skill = join(skillsDir, entry.name);
      const skillMdPath = join(skill, 'SKILL.md');
      if (!entry.isDirectory() || !existsSync(skillMdPath)) continue;

      const rawSkill = readFileSync(skillMdPath);
      const size = rawSkill.length;
      if (size > SKILL_MAX_BYTES) {
        failures.push(`skills/${entry.name}/SKILL.md is ${size} bytes, over ${SKILL_MAX_BYTES} (Antigravity cuts at 24000). Move sections into linked files`);
      }

      const head = parseFrontmatter(rawSkill.toString('utf8'));
      if (head === null) {
        failures.push(`skills/${entry.name}/SKILL.md: missing YAML frontmatter`);
      } else {
        const parsedName = parseFrontmatterName(head);
        if (!parsedName.present || !parsedName.value) {
          failures.push(`skills/${entry.name}/SKILL.md: frontmatter is missing a non-empty "name"`);
        } else if (parsedName.value !== entry.name) {
          failures.push(`skills/${entry.name}/SKILL.md: frontmatter name "${parsedName.value}" does not match folder name "${entry.name}"`);
        }
      }

      const hidden = head !== null && /^disable-model-invocation:[ \t]*true[ \t]*$/m.test(head);
      const yamlPath = join(skill, 'agents', 'openai.yaml');
      const yaml = existsSync(yamlPath) ? readFileSync(yamlPath, 'utf8').replace(/\r\n/g, '\n') : null;
      const blocks = yaml !== null && /^[ \t]*allow_implicit_invocation:[ \t]*false[ \t]*$/m.test(yaml);

      if (hidden) explicitOnly++;

      if (IMPLICIT_INVOCATION_ALLOWED.has(entry.name)) {
        if (hidden && !blocks) {
          failures.push(`skills/${entry.name}: disable-model-invocation is true but agents/openai.yaml does not set allow_implicit_invocation: false`);
        }
        if (!hidden && yaml !== null) {
          failures.push(`skills/${entry.name}: agents/openai.yaml exists but SKILL.md allows model invocation`);
        }
      } else {
        if (!hidden) {
          failures.push(`skills/${entry.name}: SKILL.md must set disable-model-invocation: true (not in IMPLICIT_INVOCATION_ALLOWED)`);
        }
        if (yaml === null) {
          failures.push(`skills/${entry.name}: agents/openai.yaml is missing (must set allow_implicit_invocation: false)`);
        } else if (!blocks) {
          failures.push(`skills/${entry.name}: agents/openai.yaml does not set allow_implicit_invocation: false`);
        }
      }
    }

    const linkedDocs = walkMarkdown(skillsDir)
      .map((file) => ({ file, relPath: rel(root, file) }))
      .filter(({ relPath }) => !/^skills\/[^/]+\/SKILL\.md$/.test(relPath))
      .sort((a, b) => sortByPath(a.relPath, b.relPath));

    for (const { file, relPath } of linkedDocs) {
      const size = readFileSync(file).length;
      if (size > LINKED_DOC_WARN_BYTES) {
        warnings.push(`${relPath} is ${size} bytes, over ${LINKED_DOC_WARN_BYTES} (consider splitting conditional sections into linked files)`);
      }
    }
  }

  const agentsDir = join(root, 'agents');
  if (existsSync(agentsDir)) {
    const agentFiles = readdirSync(agentsDir)
      .filter((name) => name.endsWith('.md'))
      .sort(sortByPath);
    for (const name of agentFiles) {
      const head = parseFrontmatter(readFileSync(join(agentsDir, name), 'utf8'));
      const tools = head?.match(/^tools:[ \t]*(.*)$/m);
      if (tools && !/^\[.*\]\s*$/.test(tools[1])) {
        failures.push(`agents/${name}: tools must be a YAML list like [Read, Grep] (Antigravity rejects "${tools[1]}")`);
      }
    }
  }

  return {
    version: source.version,
    explicitOnly,
    failures,
    warnings,
  };
}

function parseArgs(argv) {
  let root = join(dirname(fileURLToPath(import.meta.url)), '..');
  let write = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--write') {
      write = true;
    } else if (arg === '--root') {
      const value = argv[i + 1];
      if (!value || value.startsWith('-')) {
        throw new Error('--root requires a directory path');
      }
      root = resolve(value);
      i++;
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  return { root, write };
}

function isMainModule() {
  if (!process.argv[1]) return false;
  const canonical = (p) => {
    try {
      return (realpathSync.native ?? realpathSync)(p);
    } catch {
      return resolve(p);
    }
  };
  const self = canonical(fileURLToPath(import.meta.url));
  const entry = canonical(process.argv[1]);
  return process.platform === 'win32'
    ? self.toLowerCase() === entry.toLowerCase()
    : self === entry;
}

if (isMainModule()) {
  let parsed;
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
  const { version, explicitOnly, failures, warnings } = checkManifests(parsed.root, { write: parsed.write });
  for (const w of warnings) {
    console.log(`WARN ${w}`);
    if (process.env.GITHUB_ACTIONS === 'true') {
      console.log(`::warning::${escapeGha(w)}`);
    }
  }
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`version ${version}, ${explicitOnly} explicit-invocation-only skills, ${failures.length} failures, ${warnings.length} warnings`);
  process.exit(failures.length ? 1 : 0);
}
