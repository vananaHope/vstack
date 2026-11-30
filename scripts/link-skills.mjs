#!/usr/bin/env node
// Links every skill folder under skills/ into another agent tool's skill folder, so that
// Codex CLI or Antigravity CLI can run vstack as the manager (skills/v-mode/manager-tools.md).
// Claude Code installs vstack as a plugin and does not need this.
//
//   codex        -> ~/.agents/skills/<skill>
//   antigravity  -> ~/.gemini/config/skills/<skill>
//
// Folder names stay the same because the skills link to each other by relative path.
// An existing entry that is not a link to the same folder is left alone and reported.
// On Windows the links are directory junctions (no admin rights needed).
//
// Usage: node scripts/link-skills.mjs --tool codex|antigravity [--dest <dir>] [--dry-run] [--remove]
import { readdirSync, existsSync, lstatSync, readlinkSync, realpathSync, symlinkSync, unlinkSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const DEST = {
  codex: () => join(homedir(), '.agents', 'skills'),
  antigravity: () => join(homedir(), '.gemini', 'config', 'skills'),
};

const args = process.argv.slice(2);
let tool;
let dest;
let dryRun = false;
let remove = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--tool') tool = args[++i];
  else if (args[i] === '--dest') dest = resolve(args[++i]);
  else if (args[i] === '--dry-run') dryRun = true;
  else if (args[i] === '--remove') remove = true;
  else {
    console.error(`unknown argument: ${args[i]}`);
    process.exit(2);
  }
}
if (!DEST[tool]) {
  console.error('usage: node scripts/link-skills.mjs --tool codex|antigravity [--dest <dir>] [--dry-run] [--remove]');
  process.exit(2);
}
dest ??= DEST[tool]();

const root = realpathSync(join(dirname(fileURLToPath(import.meta.url)), '..'));
const skillsDir = join(root, 'skills');
const skills = readdirSync(skillsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(skillsDir, d.name, 'SKILL.md')))
  .map((d) => d.name)
  .sort();

function pointsTo(path, target) {
  try {
    if (!lstatSync(path).isSymbolicLink()) return false;
    return realpathSync(path) === realpathSync(target) || resolve(dirname(path), readlinkSync(path)) === target;
  } catch {
    return false;
  }
}

const counts = { linked: 0, kept: 0, removed: 0, conflict: 0 };
if (!dryRun && !remove) mkdirSync(dest, { recursive: true });
for (const name of skills) {
  const target = join(skillsDir, name);
  const path = join(dest, name);
  const exists = existsSync(path) || (() => { try { lstatSync(path); return true; } catch { return false; } })();
  if (remove) {
    if (pointsTo(path, target)) {
      if (!dryRun) unlinkSync(path);
      console.log(`remove   ${path}`);
      counts.removed++;
    }
    continue;
  }
  if (!exists) {
    if (!dryRun) symlinkSync(target, path, process.platform === 'win32' ? 'junction' : 'dir');
    console.log(`link     ${path} -> ${target}`);
    counts.linked++;
  } else if (pointsTo(path, target)) {
    console.log(`keep     ${path}`);
    counts.kept++;
  } else {
    console.log(`CONFLICT ${path} exists and is not a link to ${target}`);
    counts.conflict++;
  }
}

const verb = dryRun ? 'would be ' : '';
console.log(
  `${tool}: ${skills.length} skills, ${counts.linked} ${verb}linked, ${counts.kept} kept, ` +
  `${counts.removed} ${verb}removed, ${counts.conflict} conflicts (${dest})`,
);
if (!remove && counts.conflict === 0) {
  console.log('mattpocock-skills is not linked. Install it for this tool separately if you use the alignment step.');
}
process.exit(counts.conflict ? 1 : 0);
