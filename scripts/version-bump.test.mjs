import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, mkdirSync, writeFileSync, rmSync, unlinkSync, cpSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkVersionBump, evaluateVersionBump } from './version-bump.mjs';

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

  it('5. warns on plugin version when a brand-new recipe is added without bumping plugin version, and passes when plugin version is bumped', (t) => {
    const dir = makeRepo(t);
    writeFiles(dir, {
      'skills/v-mode/recipes/new-committed.md': '# 새 레시피\n\nid: new-committed · version: 1 · contract: vstack-contract@9\n',
    });
    commit(dir, 'add new recipe');
    writeFiles(dir, {
      'skills/v-mode/recipes/new-untracked.md': '# 미추적 레시피\n\n버전 줄이 없어도 새 레시피다.\n',
    });

    let res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.equal(res.warnings.length, 1);
    const [w] = res.warnings;
    assert.equal(w.group, 'recipe');
    assert.deepEqual(w.files, [
      'skills/v-mode/recipes/new-committed.md',
      'skills/v-mode/recipes/new-untracked.md',
    ]);
    assert.deepEqual(w.unchanged, [{ file: '.claude-plugin/plugin.json', value: '1.3.2' }]);
    assert.deepEqual(w.unreadable, []);
    assert.match(w.message, /1\.3\.2/);
    assert.doesNotMatch(w.message, /version: 1/);

    writeFiles(dir, {
      '.claude-plugin/plugin.json': JSON.stringify({ name: 'vstack', version: '1.3.3' }, null, 2) + '\n',
    });
    res = checkVersionBump(dir);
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

  it('18. warns with merge-base location when only merge-base version numbers are unreadable', (t) => {
    const brokenBase = {
      ...baseFiles(),
      '.claude-plugin/plugin.json': '{ broken json\n',
      'skills/v-mode/contracts/README.md': '# vstack 계약\n\n번호 문장이 없다.\n',
      'skills/v-mode/recipes/bug-fix.md': '# 버그 수정\n\n## 언제\n기준에 버전 줄이 없다.\n',
    };
    const dir = makeRepo(t, { files: brokenBase });
    writeFiles(dir, {
      '.claude-plugin/plugin.json': JSON.stringify({ name: 'vstack', version: '1.3.3' }, null, 2) + '\n',
      'skills/v-mode/contracts/README.md': '# vstack 계약\n\n**버전**: 이 계약 묶음은 `vstack-contract@10`이다.\n',
      'skills/v-mode/contracts/evidence.md': '# 증거\n\n바뀐 규칙\n',
      'skills/v-mode/recipes/bug-fix.md': '# 버그 수정\n\nid: bug-fix · version: 14 · contract: vstack-contract@10\n\n## 언제\n수정됨.\n',
      'skills/v-mode/SKILL.md': '# v-mode\n\n바뀐 절차\n',
    });

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.equal(res.warnings.length, 3);

    const contractWarn = res.warnings.find((w) => w.group === 'contract');
    assert.deepEqual(contractWarn.unreadable, [
      { file: 'skills/v-mode/contracts/README.md', what: 'contract version', where: 'merge-base' },
      { file: '.claude-plugin/plugin.json', what: 'plugin version', where: 'merge-base' },
    ]);

    const recipeWarn = res.warnings.find((w) => w.group === 'recipe');
    assert.deepEqual(recipeWarn.unreadable, [
      { file: 'skills/v-mode/recipes/bug-fix.md', what: 'recipe version', where: 'merge-base' },
      { file: '.claude-plugin/plugin.json', what: 'plugin version', where: 'merge-base' },
    ]);

    const coreWarn = res.warnings.find((w) => w.group === 'core');
    assert.deepEqual(coreWarn.unreadable, [
      { file: '.claude-plugin/plugin.json', what: 'plugin version', where: 'merge-base' },
    ]);
  });

  it('19. skips a non-git copy placed inside an outer git repository', (t) => {
    const outer = makeRepo(t);
    const nestedCopy = join(outer, 'vendor', 'vstack-copy');
    writeFiles(nestedCopy, {
      ...baseFiles(),
      'skills/v-mode/contracts/evidence.md': '# 증거\n\n사본 수정\n',
    });
    writeFiles(outer, { 'skills/v-mode/contracts/evidence.md': '# 증거\n\n바깥 수정\n' });

    const res = checkVersionBump(nestedCopy);
    assert.equal(res.skipped, true);
    assert.match(res.reason, /not a git repository/);
    assert.deepEqual(res.warnings, []);
  });

  it('20. ignores inherited GIT_DIR and GIT_WORK_TREE pointing at another repository', (t) => {
    const dirtyRepo = makeRepo(t);
    writeFiles(dirtyRepo, { 'skills/v-mode/contracts/evidence.md': '# 증거\n\n다른 저장소 수정\n' });
    const cleanRepo = makeRepo(t);

    const prevDir = process.env.GIT_DIR;
    const prevTree = process.env.GIT_WORK_TREE;
    try {
      process.env.GIT_DIR = join(dirtyRepo, '.git');
      process.env.GIT_WORK_TREE = dirtyRepo;
      const res = checkVersionBump(cleanRepo);
      assert.equal(res.skipped, false);
      assert.deepEqual(res.warnings, []);
    } finally {
      if (prevDir === undefined) delete process.env.GIT_DIR;
      else process.env.GIT_DIR = prevDir;
      if (prevTree === undefined) delete process.env.GIT_WORK_TREE;
      else process.env.GIT_WORK_TREE = prevTree;
    }
  });

  it('21. flags the original recipe path when an existing recipe is renamed outside recipes/', (t) => {
    const dir = makeRepo(t);
    git(dir, ['mv', 'skills/v-mode/recipes/bug-fix.md', 'docs/archived-bug-fix.md']);
    commit(dir, 'rename recipe out of recipes');

    const res = checkVersionBump(dir);
    assert.equal(res.skipped, false);
    assert.equal(res.warnings.length, 1);
    const [w] = res.warnings;
    assert.equal(w.group, 'recipe');
    assert.deepEqual(w.files, ['skills/v-mode/recipes/bug-fix.md']);
    assert.deepEqual(w.unchanged, [{ file: '.claude-plugin/plugin.json', value: '1.3.2' }]);
    assert.deepEqual(w.unreadable, []);
  });

  it('22. includes git stderr first line when rev-parse fails for a non-missing-repo reason such as dubious ownership', (t) => {
    const dir = makeRepo(t);
    const prev = process.env.GIT_TEST_ASSUME_DIFFERENT_OWNER;
    try {
      process.env.GIT_TEST_ASSUME_DIFFERENT_OWNER = '1';
      const res = checkVersionBump(dir);
      assert.equal(res.skipped, true);
      assert.deepEqual(res.warnings, []);
      assert.match(res.reason, /dubious ownership/i);
      assert.doesNotMatch(res.reason, /^not a git repository$/);
    } finally {
      if (prev === undefined) delete process.env.GIT_TEST_ASSUME_DIFFERENT_OWNER;
      else process.env.GIT_TEST_ASSUME_DIFFERENT_OWNER = prev;
    }
  });

  it('23. fixed-seed randomized cases (300 cases, mulberry32 seeds 101..505) match an independent spec oracle', () => {
    function mulberry32(seed) {
      let a = seed >>> 0;
      return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    const pick = (rng, list) => list[Math.floor(rng() * list.length)];
    const PLUGIN_PATH = '.claude-plugin/plugin.json';
    const CONTRACT_README_PATH = 'skills/v-mode/contracts/README.md';

    const CONTRACT_POOL = [
      'skills/v-mode/contracts/evidence.md',
      'skills/v-mode/contracts/merge-gate.md',
      'skills/v-mode/contracts/한글 계약 파일.md',
    ];
    const EXISTING_RECIPE_POOL = [
      'skills/v-mode/recipes/bug-fix.md',
      'skills/v-mode/recipes/feature.md',
      'skills/v-mode/recipes/성능 테스트.md',
    ];
    const NEW_RECIPE_POOL = [
      'skills/v-mode/recipes/new-alpha.md',
      'skills/v-mode/recipes/새 레시피.md',
    ];
    const CORE_POOL = [
      'skills/v-mode/SKILL.md',
      'skills/v-mode/delegate.md',
      'skills/orchestrate-issues/steps.md',
      'skills/orchestrate-issues/backends/orca.md',
    ];
    const NON_TARGET_POOL = [
      'docs/design.md',
      'skills/v-mode/contracts/README.md',
      'skills/v-mode/contracts/reference-policy.md',
      'skills/v-mode/recipes/FORMAT.md',
      'skills/v-mode/principles.md',
      'skills/v-mode/contracts/sub/deep.md',
      'skills/v-mode/recipes/scripts/helper.md',
      'skills/orchestrate-issues/backends/sub/note.md',
    ];

    const makePluginDoc = (state, ver) => {
      if (state === 'deleted') return null;
      if (state === 'broken') return '{ not json';
      return JSON.stringify({ name: 'vstack', version: ver });
    };

    const makeContractDoc = (state, num) => {
      if (state === 'deleted') return null;
      if (state === 'broken') return '# 계약\n\n형식이 깨짐\n';
      return `# 계약\n\n**버전**: 이 계약 묶음은 \`vstack-contract@${num}\`이다.\n`;
    };

    const makeRecipeDoc = (state, id, num) => {
      if (state === 'deleted') return null;
      if (state === 'broken') return `# ${id}\n\n## 언제\n버전 줄 없음\n`;
      return `# ${id}\n\nid: ${id} · version: ${num} · contract: vstack-contract@9\n\n## 언제\n본문\n`;
    };

    const whereLabel = (baseOk, curOk) => {
      if (!baseOk && !curOk) return 'merge-base and working tree';
      if (!baseOk) return 'merge-base';
      if (!curOk) return 'working tree';
      return null;
    };

    const seeds = [
      { seed: 101, bumpBias: false },
      { seed: 202, bumpBias: false },
      { seed: 303, bumpBias: false },
      { seed: 404, bumpBias: true },
      { seed: 505, bumpBias: true },
    ];

    let totalCases = 0;
    let zeroWarningCases = 0;

    for (const { seed, bumpBias } of seeds) {
      const rng = mulberry32(seed);
      const versionPairStates = bumpBias
        ? ['bumped', 'bumped', 'bumped', 'bumped', 'unchanged', 'base-broken', 'cur-broken', 'cur-deleted']
        : ['unchanged', 'unchanged', 'bumped', 'base-broken', 'cur-broken', 'both-broken', 'cur-deleted'];

      for (let idx = 0; idx < 60; idx++) {
        totalCases++;
        const baseMap = new Map();
        const curMap = new Map();
        const changed = [];

        const pluginPair = pick(rng, versionPairStates);
        const pBaseState = pluginPair === 'base-broken' || pluginPair === 'both-broken' ? 'broken' : 'ok';
        const pCurState = pluginPair === 'cur-broken' || pluginPair === 'both-broken'
          ? 'broken'
          : pluginPair === 'cur-deleted' ? 'deleted' : 'ok';
        const pBaseVer = '1.3.2';
        const pCurVer = pluginPair === 'bumped' ? '1.3.3' : '1.3.2';
        baseMap.set(PLUGIN_PATH, makePluginDoc(pBaseState, pBaseVer));
        curMap.set(PLUGIN_PATH, makePluginDoc(pCurState, pCurVer));

        const contractPair = pick(rng, versionPairStates);
        const cBaseState = contractPair === 'base-broken' || contractPair === 'both-broken' ? 'broken' : 'ok';
        const cCurState = contractPair === 'cur-broken' || contractPair === 'both-broken'
          ? 'broken'
          : contractPair === 'cur-deleted' ? 'deleted' : 'ok';
        baseMap.set(CONTRACT_README_PATH, makeContractDoc(cBaseState, 9));
        curMap.set(CONTRACT_README_PATH, makeContractDoc(cCurState, contractPair === 'bumped' ? 10 : 9));

        const expectedContractFiles = [];
        for (const f of CONTRACT_POOL) {
          if (rng() < 0.35) {
            changed.push(f);
            expectedContractFiles.push(f);
          }
        }

        const expectedRecipeEntries = [];
        for (const f of EXISTING_RECIPE_POOL) {
          if (rng() < 0.35) {
            changed.push(f);
            const rPair = pick(rng, [...versionPairStates, 'deleted-recipe']);
            if (rPair === 'deleted-recipe') {
              baseMap.set(f, makeRecipeDoc('ok', 'r', 5));
              curMap.set(f, null);
              expectedRecipeEntries.push({ file: f, kind: 'deleted' });
            } else {
              const rb = rPair === 'base-broken' || rPair === 'both-broken' ? 'broken' : 'ok';
              const rc = rPair === 'cur-broken' || rPair === 'both-broken'
                ? 'broken'
                : rPair === 'cur-deleted' ? 'deleted' : 'ok';
              baseMap.set(f, makeRecipeDoc(rb, 'r', 5));
              curMap.set(f, makeRecipeDoc(rc, 'r', rPair === 'bumped' ? 6 : 5));
              expectedRecipeEntries.push({
                file: f,
                kind: rc === 'deleted' ? 'deleted' : 'existing',
                baseOk: rb === 'ok',
                curOk: rc === 'ok',
                bumped: rPair === 'bumped',
              });
            }
          }
        }

        for (const f of NEW_RECIPE_POOL) {
          if (rng() < 0.25) {
            changed.push(f);
            baseMap.set(f, null);
            curMap.set(f, makeRecipeDoc(rng() < 0.5 ? 'ok' : 'broken', 'new-r', 1));
            expectedRecipeEntries.push({ file: f, kind: 'new' });
          }
        }

        const expectedCoreFiles = [];
        for (const f of CORE_POOL) {
          if (rng() < 0.35) {
            changed.push(f);
            expectedCoreFiles.push(f);
          }
        }

        for (const f of NON_TARGET_POOL) {
          if (rng() < 0.35) changed.push(f);
        }

        const pWhere = whereLabel(pBaseState === 'ok', pCurState === 'ok');
        const pUnchanged = pWhere === null && pBaseVer === pCurVer;
        const cWhere = whereLabel(cBaseState === 'ok', cCurState === 'ok');
        const cUnchanged = cWhere === null && contractPair !== 'bumped';

        const expected = [];
        if (expectedContractFiles.length) {
          const files = [...expectedContractFiles].sort();
          const unchanged = [];
          const unreadable = [];
          if (cWhere) unreadable.push({ file: CONTRACT_README_PATH, what: 'contract version', where: cWhere });
          else if (cUnchanged) unchanged.push({ file: CONTRACT_README_PATH, value: 'vstack-contract@9' });
          if (pWhere) unreadable.push({ file: PLUGIN_PATH, what: 'plugin version', where: pWhere });
          else if (pUnchanged) unchanged.push({ file: PLUGIN_PATH, value: '1.3.2' });
          if (unchanged.length || unreadable.length) {
            expected.push({ group: 'contract', files, unchanged, unreadable });
          }
        }

        if (expectedRecipeEntries.length) {
          expectedRecipeEntries.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
          const unchanged = [];
          const unreadable = [];
          const selfFlagged = new Set();
          for (const e of expectedRecipeEntries) {
            if (e.kind !== 'existing') continue;
            const rw = whereLabel(e.baseOk, e.curOk);
            if (rw) {
              unreadable.push({ file: e.file, what: 'recipe version', where: rw });
              selfFlagged.add(e.file);
            } else if (!e.bumped) {
              unchanged.push({ file: e.file, value: 'version: 5' });
              selfFlagged.add(e.file);
            }
          }
          if (pWhere) unreadable.push({ file: PLUGIN_PATH, what: 'plugin version', where: pWhere });
          else if (pUnchanged) unchanged.push({ file: PLUGIN_PATH, value: '1.3.2' });
          if (unchanged.length || unreadable.length) {
            const files = (pUnchanged || pWhere)
              ? expectedRecipeEntries.map((e) => e.file)
              : expectedRecipeEntries.filter((e) => selfFlagged.has(e.file)).map((e) => e.file);
            expected.push({ group: 'recipe', files, unchanged, unreadable });
          }
        }

        if (expectedCoreFiles.length && (pUnchanged || pWhere)) {
          expected.push({
            group: 'core',
            files: [...expectedCoreFiles].sort(),
            unchanged: pUnchanged ? [{ file: PLUGIN_PATH, value: '1.3.2' }] : [],
            unreadable: pWhere ? [{ file: PLUGIN_PATH, what: 'plugin version', where: pWhere }] : [],
          });
        }

        const actual = evaluateVersionBump({
          changedFiles: changed,
          readBase: (p) => baseMap.get(p) ?? null,
          readCurrent: (p) => curMap.get(p) ?? null,
        }).map(({ group, files, unchanged, unreadable }) => ({
          group,
          files,
          unchanged,
          unreadable,
        }));

        assert.deepEqual(actual, expected, `mismatch at seed=${seed} case=${idx}`);
        if (actual.length === 0) zeroWarningCases++;
      }
    }

    assert.equal(totalCases, 300);
    assert.ok(zeroWarningCases > 0);
  });
});
