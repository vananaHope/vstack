import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const PLUGIN_JSON = '.claude-plugin/plugin.json';
const CONTRACT_README = 'skills/v-mode/contracts/README.md';
const CONTRACT_EXCLUDED = new Set([
  CONTRACT_README,
  'skills/v-mode/contracts/reference-policy.md',
]);
const RECIPE_EXCLUDED = new Set(['skills/v-mode/recipes/FORMAT.md']);
const CORE_EXCLUDED = new Set(['skills/v-mode/principles.md']);

const INHERITED_GIT_ENV = [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_COMMON_DIR',
  'GIT_INDEX_FILE',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
];

function runGit(root, args) {
  const env = { ...process.env };
  for (const key of INHERITED_GIT_ENV) delete env[key];
  return spawnSync('git', args, {
    cwd: root,
    env,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
}

function samePath(a, b) {
  const real = (p) => (realpathSync.native ?? realpathSync)(p);
  try {
    const ra = real(a);
    const rb = real(b);
    return process.platform === 'win32' ? ra.toLowerCase() === rb.toLowerCase() : ra === rb;
  } catch {
    return false;
  }
}

function readGitFile(root, rev, repoPath) {
  const res = runGit(root, ['show', `${rev}:${repoPath}`]);
  if (res.error || res.status !== 0) return null;
  return res.stdout;
}

function readWorkingFile(root, repoPath) {
  const abs = join(root, repoPath);
  if (!existsSync(abs)) return null;
  try {
    return readFileSync(abs, 'utf8');
  } catch {
    return null;
  }
}

function parsePluginVersion(text) {
  if (text == null) return null;
  try {
    const version = JSON.parse(text)?.version;
    return typeof version === 'string' && version.trim() ? version.trim() : null;
  } catch {
    return null;
  }
}

function parseContractVersion(text) {
  if (text == null) return null;
  const m = text.match(/이 계약 묶음은\s+`(vstack-contract@\d+)`이다/);
  return m ? m[1] : null;
}

function parseRecipeVersion(text) {
  if (text == null) return null;
  const header = text.split(/^##\s/m, 1)[0];
  const m = header.match(/^id:[^\r\n]*\bversion:\s*(\d+)\b/m);
  return m ? m[1] : null;
}

function classifyPath(repoPath) {
  if (/^skills\/v-mode\/contracts\/[^/]+\.md$/.test(repoPath)) {
    return CONTRACT_EXCLUDED.has(repoPath) ? null : 'contract';
  }
  if (/^skills\/v-mode\/recipes\/[^/]+\.md$/.test(repoPath)) {
    return RECIPE_EXCLUDED.has(repoPath) ? null : 'recipe';
  }
  if (
    (/^skills\/v-mode\/[^/]+\.md$/.test(repoPath) && !CORE_EXCLUDED.has(repoPath))
    || /^skills\/orchestrate-issues\/[^/]+\.md$/.test(repoPath)
    || /^skills\/orchestrate-issues\/backends\/[^/]+\.md$/.test(repoPath)
  ) {
    return 'core';
  }
  return null;
}

function formatList(items) {
  if (items.length <= 1) return items[0] ?? '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function buildWarningMessage(group, files, unchanged) {
  const details = unchanged.map((u) => `${u.file} is still ${u.value}`).join(', ');
  const targets = formatList([...new Set(unchanged.map((u) => u.file))]);
  const pronoun = unchanged.length > 1 ? 'them' : 'it';
  return `${group} changed (${files.join(', ')}): ${details}. Bump the version in ${targets} if behavior changed, or leave ${pronoun} if wording-only`;
}

// Compares the working tree against `git merge-base <baseRef> HEAD` and warns when contract,
// recipe, or core procedure files changed without bumping their expected version numbers.
export function checkVersionBump(root, { baseRef = 'origin/main' } = {}) {
  const skip = (reason) => ({ skipped: true, reason, baseRef, mergeBase: null, warnings: [] });

  if (!existsSync(root)) return skip('not a git repository');

  const top = runGit(root, ['rev-parse', '--show-toplevel']);
  if (top.error) return skip('git is not available');
  if (top.status !== 0 || !top.stdout.trim() || !samePath(top.stdout.trim(), root)) {
    return skip('not a git repository');
  }

  const baseCheck = runGit(root, ['rev-parse', '--verify', '--quiet', `${baseRef}^{commit}`]);
  if (baseCheck.error) return skip('git is not available');
  if (baseCheck.status !== 0 || !baseCheck.stdout.trim()) {
    return skip(`${baseRef} not found`);
  }

  const mb = runGit(root, ['merge-base', baseRef, 'HEAD']);
  if (mb.error) return skip('git is not available');
  if (mb.status !== 0 || !mb.stdout.trim()) {
    return skip(`no merge-base with ${baseRef}`);
  }
  const mergeBase = mb.stdout.trim();

  const diff = runGit(root, ['diff', '--name-only', '--no-renames', '-z', mergeBase]);
  if (diff.error || diff.status !== 0) return skip(`could not diff against ${baseRef}`);
  const untracked = runGit(root, ['ls-files', '--others', '--exclude-standard', '-z']);
  if (untracked.error || untracked.status !== 0) return skip('could not list untracked files');

  const changed = [...new Set([
    ...diff.stdout.split('\0').filter(Boolean),
    ...untracked.stdout.split('\0').filter(Boolean),
  ])].sort();

  const contractFiles = [];
  const recipeFiles = [];
  const coreFiles = [];
  for (const file of changed) {
    const group = classifyPath(file);
    if (group === 'contract') contractFiles.push(file);
    else if (group === 'recipe') recipeFiles.push(file);
    else if (group === 'core') coreFiles.push(file);
  }

  const warnings = [];
  if (!contractFiles.length && !recipeFiles.length && !coreFiles.length) {
    return { skipped: false, reason: null, baseRef, mergeBase, warnings };
  }

  const basePlugin = parsePluginVersion(readGitFile(root, mergeBase, PLUGIN_JSON));
  const currentPlugin = parsePluginVersion(readWorkingFile(root, PLUGIN_JSON));
  const pluginUnchanged = basePlugin !== null && currentPlugin !== null && basePlugin === currentPlugin;

  if (contractFiles.length) {
    const baseContract = parseContractVersion(readGitFile(root, mergeBase, CONTRACT_README));
    const currentContract = parseContractVersion(readWorkingFile(root, CONTRACT_README));
    const contractUnchanged = baseContract !== null && currentContract !== null && baseContract === currentContract;
    const unchanged = [];
    if (contractUnchanged) {
      unchanged.push({ file: CONTRACT_README, label: 'contract version', value: currentContract });
    }
    if (pluginUnchanged) {
      unchanged.push({ file: PLUGIN_JSON, label: 'plugin version', value: currentPlugin });
    }
    if (unchanged.length) {
      warnings.push({
        group: 'contract',
        files: contractFiles,
        unchanged,
        message: buildWarningMessage('contract', contractFiles, unchanged),
      });
    }
  }

  if (recipeFiles.length) {
    const existingRecipes = [];
    for (const file of recipeFiles) {
      const baseText = readGitFile(root, mergeBase, file);
      if (baseText === null) continue; // New recipe absent from merge-base.
      const currentText = readWorkingFile(root, file);
      let unchangedVersion = null;
      if (currentText !== null) {
        const baseVer = parseRecipeVersion(baseText);
        const currentVer = parseRecipeVersion(currentText);
        if (baseVer !== null && currentVer !== null && baseVer === currentVer) {
          unchangedVersion = currentVer;
        }
      }
      existingRecipes.push({ file, unchangedVersion });
    }

    if (existingRecipes.length) {
      const unchangedSelf = existingRecipes.filter((r) => r.unchangedVersion !== null);
      const unchanged = unchangedSelf.map((r) => ({
        file: r.file,
        label: 'recipe version',
        value: `version: ${r.unchangedVersion}`,
      }));
      if (pluginUnchanged) {
        unchanged.push({ file: PLUGIN_JSON, label: 'plugin version', value: currentPlugin });
      }
      if (unchanged.length) {
        const affectedFiles = pluginUnchanged
          ? existingRecipes.map((r) => r.file)
          : unchangedSelf.map((r) => r.file);
        warnings.push({
          group: 'recipe',
          files: affectedFiles,
          unchanged,
          message: buildWarningMessage('recipe', affectedFiles, unchanged),
        });
      }
    }
  }

  if (coreFiles.length && pluginUnchanged) {
    const unchanged = [{ file: PLUGIN_JSON, label: 'plugin version', value: currentPlugin }];
    warnings.push({
      group: 'core',
      files: coreFiles,
      unchanged,
      message: buildWarningMessage('core', coreFiles, unchanged),
    });
  }

  return { skipped: false, reason: null, baseRef, mergeBase, warnings };
}
