#!/usr/bin/env node
// Runs every vstack check in order and fails if any of them fails:
// check-manifests.mjs, check-links.mjs (--source arguments are passed through), the Node unit
// tests in scripts/check-manifests.test.mjs and scripts/version-bump.test.mjs, and the Python
// unit tests under skills/v-mode/recipes/scripts and skills/check-limits/scripts.
// Without --source, check-links skips the closure comparison and says so; everything else runs.
//
// Usage: node scripts/check-all.mjs [--source <name>=<dir> ...]
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const linkArgs = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--source' && args[i + 1]) linkArgs.push('--source', args[++i]);
  else throw new Error(`unknown argument: ${args[i]} (only --source <name>=<dir> is passed on)`);
}

const python = process.env.PYTHON || 'python';
const unittest = (dir) => [python, ['-I', '-B', '-m', 'unittest', 'discover', '-s', dir, '-p', 'test_*.py']];
const steps = [
  ['check-manifests', process.execPath, [join('scripts', 'check-manifests.mjs')]],
  ['check-links', process.execPath, [join('scripts', 'check-links.mjs'), ...linkArgs]],
  ['test check-manifests', process.execPath, ['--test', join('scripts', 'check-manifests.test.mjs')]],
  ['test version-bump', process.execPath, ['--test', join('scripts', 'version-bump.test.mjs')]],
  ['unittest recipes/scripts', ...unittest('skills/v-mode/recipes/scripts')],
  ['unittest check-limits/scripts', ...unittest('skills/check-limits/scripts')],
];

const results = [];
for (const [name, cmd, cmdArgs] of steps) {
  console.log(`\n== ${name}: ${[cmd === process.execPath ? 'node' : cmd, ...cmdArgs].join(' ')}`);
  const run = spawnSync(cmd, cmdArgs, { cwd: root, stdio: 'inherit' });
  const code = run.error ? `not run (${run.error.code ?? run.error.message})` : run.status;
  results.push({ name, ok: code === 0, code });
}

console.log('\n== summary');
for (const r of results) console.log(`${r.ok ? 'pass' : 'FAIL'}  ${r.name}${r.ok ? '' : ` (exit ${r.code})`}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`${results.length - failed} of ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
