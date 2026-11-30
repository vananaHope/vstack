#!/usr/bin/env node
// Keeps the plugin installable in Claude Code, Codex CLI and Antigravity CLI from one repository
// (docs/adr/0019-one-plugin-three-tools.md).
//
// 1. Root plugin.json (read by Codex as the portable manifest and by Antigravity) must carry the
//    same name, version and description as .claude-plugin/plugin.json, which is the source of truth.
//    It may only use fields both tools accept.
// 2. Every skill whose SKILL.md says `disable-model-invocation: true` (honoured by Claude Code and
//    Antigravity) must have agents/openai.yaml with `allow_implicit_invocation: false` (Codex), and
//    no other skill may have one.
//
// Usage: node scripts/check-manifests.mjs [--write]   (--write rewrites root plugin.json from the source)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const write = process.argv.includes('--write');
const failures = [];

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
const ALLOWED = new Set(Object.keys(expected));
const portablePath = join(root, 'plugin.json');
if (write) writeFileSync(portablePath, JSON.stringify(expected, null, 2) + '\n');
if (!existsSync(portablePath)) {
  failures.push('plugin.json is missing (run with --write)');
} else {
  const portable = JSON.parse(readFileSync(portablePath, 'utf8'));
  for (const key of Object.keys(portable)) {
    if (!ALLOWED.has(key)) failures.push(`plugin.json: field "${key}" is not shared by Codex and Antigravity`);
  }
  for (const [key, value] of Object.entries(expected)) {
    if (JSON.stringify(portable[key]) !== JSON.stringify(value)) {
      failures.push(`plugin.json: ${key} is ${JSON.stringify(portable[key])}, .claude-plugin/plugin.json gives ${JSON.stringify(value)} (run with --write)`);
    }
  }
}

const skillsDir = join(root, 'skills');
let userOnly = 0;
for (const entry of readdirSync(skillsDir, { withFileTypes: true })) {
  const skill = join(skillsDir, entry.name);
  if (!entry.isDirectory() || !existsSync(join(skill, 'SKILL.md'))) continue;
  const head = readFileSync(join(skill, 'SKILL.md'), 'utf8').split(/^---\s*$/m)[1] ?? '';
  const hidden = /^disable-model-invocation:\s*true\s*$/m.test(head);
  const yamlPath = join(skill, 'agents', 'openai.yaml');
  const yaml = existsSync(yamlPath) ? readFileSync(yamlPath, 'utf8') : null;
  const blocks = yaml !== null && /^\s*allow_implicit_invocation:\s*false\s*$/m.test(yaml);
  if (hidden) userOnly++;
  if (hidden && !blocks) failures.push(`skills/${entry.name}: disable-model-invocation is true but agents/openai.yaml does not set allow_implicit_invocation: false`);
  if (!hidden && yaml !== null) failures.push(`skills/${entry.name}: agents/openai.yaml exists but SKILL.md allows model invocation`);
}

for (const f of failures) console.log(`FAIL ${f}`);
console.log(`version ${source.version}, ${userOnly} user-only skills, ${failures.length} failures`);
process.exit(failures.length ? 1 : 0);
