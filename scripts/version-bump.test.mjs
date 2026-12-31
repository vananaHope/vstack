import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, mkdirSync, writeFileSync, rmSync, unlinkSync, cpSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkVersionBump } from './version-bump.mjs';

const CHECK_LINKS = join(dirname(fileURLToPath(import.meta.url)), 'check-links.mjs');

let configDir;
let emptyGitConfig;
let templateRepo;
let savedGitEnv;

function cleanGitEnv(extra = {}) {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (key.startsWith('GIT_')) delete env[key];
  }
  env.GIT_CONFIG_GLOBAL = emptyGitConfig;
  env.GIT_CONFIG_NOSYSTEM = '1';
  env.GIT_TERMINAL_PROMPT = '0';
  return { ...env, ...extra };
}

function git(cwd, args) {
  const res = spawnSync('git', args, {
    cwd,
    env: cleanGitEnv(),
    encoding: 'utf8',
  });
  assert.equal(
    res.status,
    0,
    `git ${args.join(' ')} failed (status ${res.status}): ${res.stderr || res.stdout}`,
  );
  return res.stdout.trim();
}

function writeFiles(root, files) {
  for (const [relPath, content] of Object.entries(files)) {
    const abs = join(root, relPath);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content, 'utf8');
  }
}

function baseFiles() {
  return {
    '.claude-plugin/plugin.json': JSON.stringify({ name: 'vstack', version: '1.3.2' }, null, 2) + '\n',
    'skills/v-mode/contracts/README.md': [
      '# vstack 계약',
      '',
      '**버전**: 이 계약 묶음은 `vstack-contract@9`이다.',
      '',
    ].join('\n'),
    'skills/v-mode/contracts/evidence.md': '# 증거\n\n기본 규칙\n',
    'skills/v-mode/contracts/merge-gate.md': '# 병합 관문\n\n기본 판정\n',
    'skills/v-mode/contracts/reference-policy.md': '# 참조 정책\n',
    'skills/v-mode/recipes/FORMAT.md': '# 레시피 형식\n',
    'skills/v-mode/recipes/bug-fix.md': [
      '# 버그 수정',
      '',
      'id: bug-fix · version: 13 · contract: vstack-contract@9',
      '',
      '## 언제',
      '결함을 고친다.',
      '',
    ].join('\n'),
    'skills/v-mode/recipes/feature.md': [
      '# 기능',
      '',
      'id: feature · version: 8 · contract: vstack-contract@9',
      '',
      '## 언제',
      '기능을 더한다.',
      '',
    ].join('\n'),
    'skills/v-mode/SKILL.md': '# v-mode\n\n기본 절차\n',
    'skills/v-mode/principles.md': '# 원칙 색인\n',
    'skills/orchestrate-issues/steps.md': '# 지휘 단계\n',
    'skills/orchestrate-issues/backends/orca.md': '# Orca 백엔드\n',
    'docs/design.md': '# 설계\n\n## 변경 이력\n\n- 1.3.2: 초기\n',
  };
}

function makeTempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'vstack-vb-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function commit(cwd, message) {
  git(cwd, ['add', '-A']);
  git(cwd, ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', 'commit', '-m', message]);
}

function makeRepo(t, { withOriginMain = true, files = null } = {}) {
  const dir = makeTempDir(t);
  if (files === null) {
    cpSync(templateRepo, dir, { recursive: true });
    if (!withOriginMain) {
      git(dir, ['update-ref', '-d', 'refs/remotes/origin/main']);
    }
    return dir;
  }
  git(dir, ['init', '-b', 'main']);
  git(dir, ['config', 'core.autocrlf', 'false']);
  writeFiles(dir, files);
  commit(dir, 'base');
  if (withOriginMain) {
    git(dir, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);
  }
  return dir;
}

function minimalCheckLinksFiles() {
  return {
    '.claude-plugin/plugin.json': JSON.stringify({ name: 'vstack', version: '1.3.2' }, null, 2) + '\n',
    'upstream.json': JSON.stringify({
      sources: {},
      imports: [],
      own: [{ to: 'skills', stage: 1 }],
    }, null, 2) + '\n',
    'UPSTREAM.md': '# 출처\n\n## 고친 내용\n',
    'docs/design.md': '# 설계\n\n## 변경 이력\n\n- 1.3.2: 기준 버전\n',
    'docs/agents/orchestration.md': '# 프로젝트 설정\n\n## 병합\n\n- 기본 브랜치: main\n',
    'skills/v-mode/SKILL.md': [
      '# v-mode',
      '',
      '### 2. 작업 유형과 레시피',
      '',
      '| 유형 | 레시피 |',
      '| --- | --- |',
      '| 버그 | [bug-fix](recipes/bug-fix.md) |',
      '',
      '| 항목 | 설명 |',
      '| --- | --- |',
      '| 원문 스킬 | 없음 |',
      '',
    ].join('\n'),
    'skills/v-mode/delegate.md': [
      '# 맡기기',
      '',
      '### 프로젝트 설정',
      '',
      '| 절 | 내용 |',
      '| --- | --- |',
      '| 병합 | 기본 브랜치 |',
      '',
    ].join('\n'),
    'skills/v-mode/contracts/README.md': '# 계약\n\n**버전**: 이 계약 묶음은 `vstack-contract@9`이다.\n',
    'skills/v-mode/contracts/evidence.md': '# 증거\n\n기본 규칙\n',
    'skills/v-mode/recipes/bug-fix.md': '# 버그 수정\n\nid: bug-fix · version: 13 · contract: vstack-contract@9\n',
    'skills/orchestrate-issues/setup.md': [
      '# 설정',
      '',
      '```markdown',
      '# 프로젝트 설정',
      '',
      '## 병합',
      '```',
      '',
    ].join('\n'),
  };
}

describe('checkVersionBump', () => {
  before(() => {
    configDir = mkdtempSync(join(tmpdir(), 'vstack-vb-cfg-'));
    emptyGitConfig = join(configDir, 'empty.gitconfig');
    writeFileSync(emptyGitConfig, '', 'utf8');
    savedGitEnv = {};
    for (const key of Object.keys(process.env)) {
      if (key.startsWith('GIT_')) {
        savedGitEnv[key] = process.env[key];
        delete process.env[key];
      }
    }
    process.env.GIT_CONFIG_GLOBAL = emptyGitConfig;
    process.env.GIT_CONFIG_NOSYSTEM = '1';
    process.env.GIT_TERMINAL_PROMPT = '0';

    templateRepo = join(configDir, 'template-repo');
    mkdirSync(templateRepo);
    git(templateRepo, ['init', '-b', 'main']);
    git(templateRepo, ['config', 'core.autocrlf', 'false']);
    writeFiles(templateRepo, baseFiles());
    commit(templateRepo, 'base');
    git(templateRepo, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);
  });

  after(() => {
    for (const key of Object.keys(process.env)) {
      if (key.startsWith('GIT_')) delete process.env[key];
    }
    for (const [key, value] of Object.entries(savedGitEnv)) {
      process.env[key] = value;
    }
    rmSync(configDir, { recursive: true, force: true });
  });

  it('1. warns on both contract version and plugin version when only contract files change', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      'skills/v-mode/contracts/evidence.md': '# 증거\n\n새 규칙\n',
      'skills/v-mode/contracts/merge-gate.md': '# 병합 관문\n\n새 판정\n',
    });
    commit(dir, 'update contracts');

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.equal(res.warnings.length, 1);
    const [w] = res.warnings;
    assert.equal(w.group, 'contract');
    assert.deepEqual(w.files, [
      'skills/v-mode/contracts/evidence.md',
      'skills/v-mode/contracts/merge-gate.md',
    ]);
    assert.match(w.message, /vstack-contract@9/);
    assert.match(w.message, /1\.3\.2/);
    assert.match(w.message, /skills\/v-mode\/contracts\/README\.md/);
    assert.match(w.message, /\.claude-plugin\/plugin\.json/);
  });

  it('2. produces no warning when contract change bumps both contract and plugin versions', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      'skills/v-mode/contracts/evidence.md': '# 증거\n\n새 규칙\n',
      'skills/v-mode/contracts/README.md': '# vstack 계약\n\n**버전**: 이 계약 묶음은 `vstack-contract@10`이다.\n',
      '.claude-plugin/plugin.json': JSON.stringify({ name: 'vstack', version: '1.3.3' }, null, 2) + '\n',
    });
    commit(dir, 'update contract with versions');

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.deepEqual(res.warnings, []);
  });

  it('3. warns only on contract version when contract change bumps plugin version alone', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      'skills/v-mode/contracts/evidence.md': '# 증거\n\n새 규칙\n',
      '.claude-plugin/plugin.json': JSON.stringify({ name: 'vstack', version: '1.3.3' }, null, 2) + '\n',
    });
    commit(dir, 'update contract and plugin version');

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.equal(res.warnings.length, 1);
    const [w] = res.warnings;
    assert.equal(w.group, 'contract');
    assert.deepEqual(w.unchanged.map((u) => u.file), ['skills/v-mode/contracts/README.md']);
    assert.match(w.message, /vstack-contract@9/);
    assert.doesNotMatch(w.message, /plugin\.json/);
  });

  it('4. warns only on unchanged recipe version when plugin version is bumped (including multi-recipe partial bump)', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      '.claude-plugin/plugin.json': JSON.stringify({ name: 'vstack', version: '1.3.3' }, null, 2) + '\n',
      'skills/v-mode/recipes/bug-fix.md': [
        '# 버그 수정',
        '',
        'id: bug-fix · version: 13 · contract: vstack-contract@9',
        '',
        '## 언제',
        '새 단계 추가.',
        '',
      ].join('\n'),
      'skills/v-mode/recipes/feature.md': [
        '# 기능',
        '',
        'id: feature · version: 9 · contract: vstack-contract@9',
        '',
        '## 언제',
        '기능을 더하고 버전도 올림.',
        '',
      ].join('\n'),
    });
    commit(dir, 'update two recipes, bump only one');

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.equal(res.warnings.length, 1);
    const [w] = res.warnings;
    assert.equal(w.group, 'recipe');
    assert.deepEqual(w.files, ['skills/v-mode/recipes/bug-fix.md']);
    assert.deepEqual(w.unchanged.map((u) => u.file), ['skills/v-mode/recipes/bug-fix.md']);
    assert.match(w.message, /version: 13/);
    assert.doesNotMatch(w.message, /feature\.md/);
    assert.doesNotMatch(w.message, /plugin\.json/);
  });

  it('4b. multi-recipe change with plugin version unchanged flags only unbumped recipe for self version plus plugin version', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      'skills/v-mode/recipes/bug-fix.md': '# 버그 수정\n\nid: bug-fix · version: 13 · contract: vstack-contract@9\n\n변경\n',
      'skills/v-mode/recipes/feature.md': '# 기능\n\nid: feature · version: 9 · contract: vstack-contract@9\n\n변경\n',
    });

    const res = checkVersionBump(dir);
    assert.equal(res.warnings.length, 1);
    const [w] = res.warnings;
    assert.equal(w.group, 'recipe');
    assert.deepEqual(w.files, [
      'skills/v-mode/recipes/bug-fix.md',
      'skills/v-mode/recipes/feature.md',
    ]);
    assert.deepEqual(
      w.unchanged.map((u) => u.file),
      ['skills/v-mode/recipes/bug-fix.md', '.claude-plugin/plugin.json'],
    );
    assert.match(w.message, /version: 13/);
    assert.match(w.message, /1\.3\.2/);
  });

  it('5. produces no warning for a brand-new recipe absent from merge-base', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      'skills/v-mode/recipes/new-committed.md': '# 새 레시피\n\nid: new-committed · version: 1 · contract: vstack-contract@9\n',
    });
    commit(dir, 'add new recipe');
    writeFiles(dir, {
      'skills/v-mode/recipes/new-untracked.md': '# 미추적 레시피\n\nid: new-untracked · version: 1 · contract: vstack-contract@9\n',
    });

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.deepEqual(res.warnings, []);
  });

  it('6. warns on plugin version and groups all changed core procedure files onto one line', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      'skills/v-mode/SKILL.md': '# v-mode\n\n바뀐 절차\n',
      'skills/orchestrate-issues/steps.md': '# 지휘 단계\n\n바뀐 단계\n',
      'skills/orchestrate-issues/backends/orca.md': '# Orca 백엔드\n\n바뀐 백엔드\n',
    });
    commit(dir, 'update core procedures');

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.equal(res.warnings.length, 1);
    const [w] = res.warnings;
    assert.equal(w.group, 'core');
    assert.deepEqual(w.files, [
      'skills/orchestrate-issues/backends/orca.md',
      'skills/orchestrate-issues/steps.md',
      'skills/v-mode/SKILL.md',
    ]);
    assert.match(w.message, /1\.3\.2/);
    assert.match(w.message, /\.claude-plugin\/plugin\.json/);
  });

  it('7. produces no warning when core procedure change bumps plugin version', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      'skills/v-mode/SKILL.md': '# v-mode\n\n바뀐 절차\n',
      '.claude-plugin/plugin.json': JSON.stringify({ name: 'vstack', version: '1.3.3' }, null, 2) + '\n',
    });
    commit(dir, 'update core and plugin version');

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.deepEqual(res.warnings, []);
  });

  it('8. produces no warning when only non-target files change', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      'docs/design.md': '# 설계\n\n설명 보강\n\n## 변경 이력\n\n- 1.3.2: 초기\n',
      'skills/v-mode/contracts/README.md': '# vstack 계약\n\n설명 보강\n\n**버전**: 이 계약 묶음은 `vstack-contract@9`이다.\n',
      'skills/v-mode/contracts/reference-policy.md': '# 참조 정책\n\n갱신\n',
      'skills/v-mode/principles.md': '# 원칙 색인\n\n갱신\n',
      'skills/v-mode/recipes/FORMAT.md': '# 레시피 형식\n\n갱신\n',
      'skills/v-mode/contracts/nested/note.md': '# 하위 문서\n',
      'skills/v-mode/recipes/scripts/helper.md': '# 하위 문서\n',
      'skills/orchestrate-issues/backends/nested/note.md': '# 하위 문서\n',
    });
    commit(dir, 'update non-target files');

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.deepEqual(res.warnings, []);
  });

  it('9. detects uncommitted edits (unstaged, staged, and untracked)', (t) => {
    const dir = makeRepo(t);

    writeFiles(dir, { 'skills/v-mode/SKILL.md': '# v-mode\n\n미스테이지 수정\n' });
    let res = checkVersionBump(dir);
    assert.equal(res.warnings.length, 1);
    assert.equal(res.warnings[0].group, 'core');
    assert.deepEqual(res.warnings[0].files, ['skills/v-mode/SKILL.md']);

    git(dir, ['add', 'skills/v-mode/SKILL.md']);
    res = checkVersionBump(dir);
    assert.equal(res.warnings.length, 1);
    assert.equal(res.warnings[0].group, 'core');

    writeFiles(dir, { 'skills/v-mode/contracts/new-rule.md': '# 새 계약\n' });
    res = checkVersionBump(dir);
    assert.equal(res.warnings.length, 2);
    assert.deepEqual(res.warnings.map((w) => w.group), ['contract', 'core']);
  });

  it('10. detects deleted target files and only expects plugin version for deleted existing recipes', (t) => {
    const dir = makeRepo(t);
    unlinkSync(join(dir, 'skills/v-mode/recipes/bug-fix.md'));
    unlinkSync(join(dir, 'skills/v-mode/contracts/evidence.md'));

    let res = checkVersionBump(dir);
    assert.equal(res.warnings.length, 2);
    const recipeWarn = res.warnings.find((w) => w.group === 'recipe');
    assert.ok(recipeWarn);
    assert.deepEqual(recipeWarn.files, ['skills/v-mode/recipes/bug-fix.md']);
    assert.deepEqual(recipeWarn.unchanged.map((u) => u.file), ['.claude-plugin/plugin.json']);

    writeFiles(dir, {
      '.claude-plugin/plugin.json': JSON.stringify({ name: 'vstack', version: '1.3.3' }, null, 2) + '\n',
    });
    res = checkVersionBump(dir);
    assert.equal(res.warnings.length, 1);
    assert.equal(res.warnings[0].group, 'contract');
  });

  it('11. does not count changes committed on origin/main after merge-base', (t) => {
    const dir = makeRepo(t);
    git(dir, ['checkout', '-b', 'feature']);

    git(dir, ['checkout', 'main']);
    writeFiles(dir, {
      'skills/v-mode/contracts/evidence.md': '# 증거\n\nmain 쪽 변경\n',
      'skills/v-mode/SKILL.md': '# v-mode\n\nmain 쪽 변경\n',
    });
    commit(dir, 'advance main');
    git(dir, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);

    git(dir, ['checkout', 'feature']);
    writeFiles(dir, { 'docs/design.md': '# 설계\n\nfeature 문서 수정\n\n## 변경 이력\n\n- 1.3.2: 초기\n' });
    commit(dir, 'feature docs only');

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.deepEqual(res.warnings, []);
  });

  it('12. skips without error or warning when origin/main does not exist', (t) => {
    const dir = makeRepo(t, { withOriginMain: false });
    writeFiles(dir, { 'skills/v-mode/contracts/evidence.md': '# 증거\n\n수정\n' });

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, true);
    assert.match(res.reason, /origin\/main/);
    assert.deepEqual(res.warnings, []);
  });

  it('13. skips without error or warning when directory is not a git repository', (t) => {
    const dir = makeTempDir(t);
    writeFiles(dir, baseFiles());

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, true);
    assert.match(res.reason, /not a git repository/);
    assert.deepEqual(res.warnings, []);
  });

  it('14. check-links.mjs exits 0 on version-bump warnings and emits ::warning:: in GitHub Actions', (t) => {
    const dir = makeRepo(t, { files: minimalCheckLinksFiles() });
    writeFiles(dir, {
      'skills/v-mode/contracts/evidence.md': '# 증거\n\n바뀐 규칙\n',
    });

    const localEnv = cleanGitEnv();
    delete localEnv.GITHUB_ACTIONS;
    const localRun = spawnSync(process.execPath, [CHECK_LINKS, '--root', dir], {
      cwd: dir,
      env: localEnv,
      encoding: 'utf8',
    });
    assert.equal(localRun.status, 0, localRun.stderr || localRun.stdout);
    assert.match(localRun.stdout, /^WARN\s+contract changed \(skills\/v-mode\/contracts\/evidence\.md\):/m);
    assert.match(localRun.stdout, /vstack-contract@9/);
    assert.match(localRun.stdout, /1\.3\.2/);
    assert.match(localRun.stdout, /checked \d+ paths: 0 failures, 1 warnings,/);
    assert.doesNotMatch(localRun.stdout, /^::warning::/m);

    const ghaRun = spawnSync(process.execPath, [CHECK_LINKS, '--root', dir], {
      cwd: dir,
      env: cleanGitEnv({ GITHUB_ACTIONS: 'true' }),
      encoding: 'utf8',
    });
    assert.equal(ghaRun.status, 0, ghaRun.stderr || ghaRun.stdout);
    assert.match(ghaRun.stdout, /^::warning::contract changed \(skills\/v-mode\/contracts\/evidence\.md\):/m);
  });

  it('14b. check-links.mjs prints a skip notice and exits 0 outside git repositories', (t) => {
    const dir = makeTempDir(t);
    writeFiles(dir, minimalCheckLinksFiles());

    const run = spawnSync(process.execPath, [CHECK_LINKS, '--root', dir], {
      cwd: dir,
      env: cleanGitEnv(),
      encoding: 'utf8',
    });
    assert.equal(run.status, 0, run.stderr || run.stdout);
    assert.match(run.stdout, /^version-bump skipped \(not a git repository\)/m);
    assert.match(run.stdout, /checked \d+ paths: 0 failures, 0 warnings,/);
  });

  it('15. warns when contract version line cannot be parsed after a contract change', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      'skills/v-mode/contracts/evidence.md': '# 증거\n\n바뀐 규칙\n',
      'skills/v-mode/contracts/README.md': '# vstack 계약\n\n**버전**: 계약 번호 문장이 바뀜.\n',
      '.claude-plugin/plugin.json': JSON.stringify({ name: 'vstack', version: '1.3.3' }, null, 2) + '\n',
    });

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.equal(res.warnings.length, 1);
    const [w] = res.warnings;
    assert.equal(w.group, 'contract');
    assert.deepEqual(w.unchanged, []);
    assert.deepEqual(w.unreadable, [{
      file: 'skills/v-mode/contracts/README.md',
      what: 'contract version',
      where: 'working tree',
    }]);
    assert.match(w.message, /could not read contract version from skills\/v-mode\/contracts\/README\.md/);
  });

  it('16. warns when an existing recipe drops its version line, but not for a new recipe without one', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      '.claude-plugin/plugin.json': JSON.stringify({ name: 'vstack', version: '1.3.3' }, null, 2) + '\n',
      'skills/v-mode/recipes/bug-fix.md': '# 버그 수정\n\n## 언제\n버전 줄이 사라졌다.\n',
      'skills/v-mode/recipes/new-no-version.md': '# 새 레시피\n\n버전 줄이 없는 새 파일.\n',
    });

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.equal(res.warnings.length, 1);
    const [w] = res.warnings;
    assert.equal(w.group, 'recipe');
    assert.deepEqual(w.files, ['skills/v-mode/recipes/bug-fix.md']);
    assert.deepEqual(w.unchanged, []);
    assert.deepEqual(w.unreadable, [{
      file: 'skills/v-mode/recipes/bug-fix.md',
      what: 'recipe version',
      where: 'working tree',
    }]);
    assert.match(w.message, /could not read recipe version from skills\/v-mode\/recipes\/bug-fix\.md/);
    assert.doesNotMatch(w.message, /new-no-version\.md/);
  });

  it('17. warns when plugin.json version cannot be read after a core change', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      'skills/v-mode/SKILL.md': '# v-mode\n\n바뀐 절차\n',
      '.claude-plugin/plugin.json': '{ invalid json\n',
    });

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.equal(res.warnings.length, 1);
    const [w] = res.warnings;
    assert.equal(w.group, 'core');
    assert.deepEqual(w.unchanged, []);
    assert.deepEqual(w.unreadable, [{
      file: '.claude-plugin/plugin.json',
      what: 'plugin version',
      where: 'working tree',
    }]);
    assert.match(w.message, /could not read plugin version from \.claude-plugin\/plugin\.json/);
  });
});
