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

function unreadableWhere(baseVal, currentVal) {
  if (baseVal === null && currentVal === null) return 'merge-base and working tree';
  if (baseVal === null) return 'merge-base';
  if (currentVal === null) return 'working tree';
  return null;
}

function buildWarningMessage(group, files, unchanged, unreadable) {
  const details = [
    ...unreadable.map((u) => `could not read ${u.what} from ${u.file} (${u.where})`),
    ...unchanged.map((u) => `${u.file} is still ${u.value}`),
  ].join(', ');
  const unreadableFiles = [...new Set(unreadable.map((u) => u.file))];
  const unchangedFiles = [...new Set(unchanged.map((u) => u.file))];
  const actions = [];
  if (unreadableFiles.length) {
    actions.push(`Check ${formatList(unreadableFiles)}`);
  }
  if (unchangedFiles.length) {
    const targets = formatList(unchangedFiles);
    const pronoun = unchangedFiles.length > 1 ? 'them' : 'it';
    const verb = actions.length ? 'bump' : 'Bump';
    actions.push(`${verb} the version in ${targets} if behavior changed, or leave ${pronoun} if wording-only`);
  } else {
    actions.push('bump the version if behavior changed');
  }
  return `${group} changed (${files.join(', ')}): ${details}. ${actions.join(' and ')}`;
}

export function evaluateVersionBump({ changedFiles, readBase, readCurrent }) {
  const contractFiles = [];
  const recipeFiles = [];
  const coreFiles = [];
  for (const file of [...new Set(changedFiles)].sort()) {
    const group = classifyPath(file);
    if (group === 'contract') contractFiles.push(file);
    else if (group === 'recipe') recipeFiles.push(file);
    else if (group === 'core') coreFiles.push(file);
  }

  const warnings = [];
  if (!contractFiles.length && !recipeFiles.length && !coreFiles.length) {
    return warnings;
  }

  const basePlugin = parsePluginVersion(readBase(PLUGIN_JSON));
  const currentPlugin = parsePluginVersion(readCurrent(PLUGIN_JSON));
  const pluginWhere = unreadableWhere(basePlugin, currentPlugin);
  const pluginUnreadable = pluginWhere
    ? { file: PLUGIN_JSON, what: 'plugin version', where: pluginWhere }
    : null;
  const pluginUnchanged = pluginUnreadable === null && basePlugin === currentPlugin;

  if (contractFiles.length) {
    const baseContract = parseContractVersion(readBase(CONTRACT_README));
    const currentContract = parseContractVersion(readCurrent(CONTRACT_README));
    const contractWhere = unreadableWhere(baseContract, currentContract);
    const unchanged = [];
    const unreadable = [];
    if (contractWhere) {
      unreadable.push({ file: CONTRACT_README, what: 'contract version', where: contractWhere });
    } else if (baseContract === currentContract) {
      unchanged.push({ file: CONTRACT_README, value: currentContract });
    }
    if (pluginUnreadable) {
      unreadable.push(pluginUnreadable);
    } else if (pluginUnchanged) {
      unchanged.push({ file: PLUGIN_JSON, value: currentPlugin });
    }
    if (unchanged.length || unreadable.length) {
      warnings.push({
        group: 'contract',
        files: contractFiles,
        unchanged,
        unreadable,
        message: buildWarningMessage('contract', contractFiles, unchanged, unreadable),
      });
    }
  }

  if (recipeFiles.length) {
    const checkedRecipes = [];
    for (const file of recipeFiles) {
      const baseText = readBase(file);
      const currentText = readCurrent(file);
      let unchangedVersion = null;
      let unreadableVersion = null;
      if (baseText !== null && currentText !== null) {
        const baseVer = parseRecipeVersion(baseText);
        const currentVer = parseRecipeVersion(currentText);
        const verWhere = unreadableWhere(baseVer, currentVer);
        if (verWhere) {
          unreadableVersion = { file, what: 'recipe version', where: verWhere };
        } else if (baseVer === currentVer) {
          unchangedVersion = currentVer;
        }
      }
      checkedRecipes.push({ file, unchangedVersion, unreadableVersion });
    }

    const unchangedSelf = checkedRecipes.filter((r) => r.unchangedVersion !== null);
    const unreadableSelf = checkedRecipes.filter((r) => r.unreadableVersion !== null);
    const unchanged = unchangedSelf.map((r) => ({
      file: r.file,
      value: `version: ${r.unchangedVersion}`,
    }));
    const unreadable = unreadableSelf.map((r) => r.unreadableVersion);
    if (pluginUnreadable) {
      unreadable.push(pluginUnreadable);
    } else if (pluginUnchanged) {
      unchanged.push({ file: PLUGIN_JSON, value: currentPlugin });
    }
    if (unchanged.length || unreadable.length) {
      const affectedFiles = (pluginUnchanged || pluginUnreadable)
        ? checkedRecipes.map((r) => r.file)
        : checkedRecipes
          .filter((r) => r.unchangedVersion !== null || r.unreadableVersion !== null)
          .map((r) => r.file);
      warnings.push({
        group: 'recipe',
        files: affectedFiles,
        unchanged,
        unreadable,
        message: buildWarningMessage('recipe', affectedFiles, unchanged, unreadable),
      });
    }
  }

  if (coreFiles.length && (pluginUnchanged || pluginUnreadable)) {
    const unchanged = pluginUnchanged ? [{ file: PLUGIN_JSON, value: currentPlugin }] : [];
    const unreadable = pluginUnreadable ? [pluginUnreadable] : [];
    warnings.push({
      group: 'core',
      files: coreFiles,
      unchanged,
      unreadable,
      message: buildWarningMessage('core', coreFiles, unchanged, unreadable),
    });
  }

  return warnings;
}

export function checkVersionBump(root, { baseRef = 'origin/main' } = {}) {
  const skip = (reason) => ({ skipped: true, reason, baseRef, mergeBase: null, warnings: [] });

  if (!existsSync(root)) return skip('not a git repository');

  const top = runGit(root, ['rev-parse', '--show-toplevel']);
  if (top.error) return skip('git is not available');
  if (top.status !== 0) {
    const firstLine = (top.stderr || top.stdout || '')
      .split(/\r?\n/)
      .find((line) => line.trim())
      ?.trim();
    if (!firstLine || /not a git repository/i.test(firstLine)) {
      return skip('not a git repository');
    }
    return skip(firstLine);
  }
  if (!top.stdout.trim() || !samePath(top.stdout.trim(), root)) {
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

  const changedFiles = [
    ...diff.stdout.split('\0').filter(Boolean),
    ...untracked.stdout.split('\0').filter(Boolean),
  ];

  const warnings = evaluateVersionBump({
    changedFiles,
    readBase: (repoPath) => readGitFile(root, mergeBase, repoPath),
    readCurrent: (repoPath) => readWorkingFile(root, repoPath),
  });

  return { skipped: false, reason: null, baseRef, mergeBase, warnings };
}
