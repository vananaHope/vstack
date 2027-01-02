import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, unlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  checkManifests,
  SKILL_MAX_BYTES,
  LINKED_DOC_WARN_BYTES,
  IMPLICIT_INVOCATION_ALLOWED,
} from './check-manifests.mjs';

const CHECK_MANIFESTS = join(dirname(fileURLToPath(import.meta.url)), 'check-manifests.mjs');

const BASE_SOURCE_PLUGIN = {
  name: 'vstack',
  version: '1.3.3',
  description: 'Test plugin',
  repository: 'https://example.com/vstack',
  license: 'MIT',
  keywords: ['vstack'],
};

const BASE_PORTABLE_PLUGIN = {
  name: BASE_SOURCE_PLUGIN.name,
  version: BASE_SOURCE_PLUGIN.version,
  description: BASE_SOURCE_PLUGIN.description,
  homepage: BASE_SOURCE_PLUGIN.repository,
  repository: BASE_SOURCE_PLUGIN.repository,
  license: BASE_SOURCE_PLUGIN.license,
  keywords: BASE_SOURCE_PLUGIN.keywords,
};

const OPENAI_YAML_BLOCK = 'policy:\n  allow_implicit_invocation: false\n';

function writeFiles(root, files) {
  for (const [relPath, content] of Object.entries(files)) {
    const abs = join(root, relPath);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content, 'utf8');
  }
}

function makeFixture(t, extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'vstack-cm-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFiles(dir, {
    '.claude-plugin/plugin.json': JSON.stringify(BASE_SOURCE_PLUGIN, null, 2) + '\n',
    'plugin.json': JSON.stringify(BASE_PORTABLE_PLUGIN, null, 2) + '\n',
    'skills/v-mode/SKILL.md': [
      '---',
      'name: v-mode',
      'disable-model-invocation: true',
      '---',
      '',
      '# v-mode',
      '',
    ].join('\n'),
    'skills/v-mode/agents/openai.yaml': OPENAI_YAML_BLOCK,
    'skills/check-limits/SKILL.md': [
      '---',
      'name: check-limits',
      '---',
      '',
      '# check-limits',
      '',
    ].join('\n'),
    'agents/explorer.md': [
      '---',
      'name: explorer',
      'tools: [Read, Grep]',
      '---',
      '',
      '# explorer',
      '',
    ].join('\n'),
    ...extra,
  });
  return dir;
}

function runCli(args, extraEnv = {}) {
  const env = { ...process.env };
  delete env.GITHUB_ACTIONS;
  return spawnSync(process.execPath, [CHECK_MANIFESTS, ...args], {
    env: { ...env, ...extraEnv },
    encoding: 'utf8',
  });
}

function padToBytes(prefix, totalBytes) {
  const prefixBytes = Buffer.byteLength(prefix, 'utf8');
  assert.ok(prefixBytes <= totalBytes, 'prefix already exceeds target bytes');
  return prefix + 'a'.repeat(totalBytes - prefixBytes);
}

describe('checkManifests', () => {
  it('passes on a clean fixture and exits 0 via CLI', (t) => {
    const dir = makeFixture(t);

    const res = checkManifests(dir);
    assert.deepEqual(res, {
      version: '1.3.3',
      explicitOnly: 1,
      failures: [],
      warnings: [],
    });
    assert.ok(IMPLICIT_INVOCATION_ALLOWED.has('check-limits'));

    const cli = runCli(['--root', dir]);
    assert.equal(cli.status, 0, cli.stderr || cli.stdout);
    assert.equal(
      cli.stdout.trim(),
      'version 1.3.3, 1 explicit-invocation-only skills, 0 failures, 0 warnings',
    );
  });

  it('rejects unknown CLI arguments and missing --root values', () => {
    const unknown = runCli(['--bogus']);
    assert.notEqual(unknown.status, 0);
    assert.match(unknown.stderr, /unknown argument: --bogus/);

    const missingEnd = runCli(['--root']);
    assert.notEqual(missingEnd.status, 0);
    assert.match(missingEnd.stderr, /--root requires a directory path/);

    const missingBeforeFlag = runCli(['--root', '--write']);
    assert.notEqual(missingBeforeFlag.status, 0);
    assert.match(missingBeforeFlag.stderr, /--root requires a directory path/);
  });

  it('enforces skill folder name against frontmatter name, quotes, missing frontmatter, and CRLF', (t) => {
    const dir = makeFixture(t, {
      'skills/mismatch/SKILL.md': '---\nname: other-name\ndisable-model-invocation: true\n---\n# mismatch\n',
      'skills/mismatch/agents/openai.yaml': OPENAI_YAML_BLOCK,
      'skills/no-name/SKILL.md': '---\ndisable-model-invocation: true\n---\n# no-name\n',
      'skills/no-name/agents/openai.yaml': OPENAI_YAML_BLOCK,
      'skills/empty-name/SKILL.md': '---\nname: ""\ndisable-model-invocation: true\n---\n# empty-name\n',
      'skills/empty-name/agents/openai.yaml': OPENAI_YAML_BLOCK,
      'skills/quoted-space/SKILL.md': '---\nname: "quoted-space "\ndisable-model-invocation: true\n---\n# space\n',
      'skills/quoted-space/agents/openai.yaml': OPENAI_YAML_BLOCK,
      'skills/foo/SKILL.md': '---\nname: Foo\ndisable-model-invocation: true\n---\n# case\n',
      'skills/foo/agents/openai.yaml': OPENAI_YAML_BLOCK,
      'skills/body-hr/SKILL.md': '# Heading\n\n---\nname: body-hr\ndisable-model-invocation: true\n---\n',
      'skills/body-hr/agents/openai.yaml': OPENAI_YAML_BLOCK,
      'skills/double-quoted/SKILL.md': '---\nname: "double-quoted"\ndisable-model-invocation: true\n---\n# ok\n',
      'skills/double-quoted/agents/openai.yaml': OPENAI_YAML_BLOCK,
      'skills/single-quoted/SKILL.md': "---\nname: 'single-quoted'\ndisable-model-invocation: true\n---\n# ok\n",
      'skills/single-quoted/agents/openai.yaml': OPENAI_YAML_BLOCK,
      'skills/crlf-skill/SKILL.md': '---\r\nname: "crlf-skill"\r\ndisable-model-invocation: true\r\n---\r\n# ok\r\n',
      'skills/crlf-skill/agents/openai.yaml': 'policy:\r\n  allow_implicit_invocation: false\r\n',
      'skills/bom-skill/SKILL.md': '\uFEFF---\nname: bom-skill\ndisable-model-invocation: true\n---\n# ok\n',
      'skills/bom-skill/agents/openai.yaml': OPENAI_YAML_BLOCK,
    });

    const res = checkManifests(dir);
    assert.ok(res.failures.some((f) => f.includes('skills/mismatch/SKILL.md') && f.includes('other-name')));
    assert.ok(res.failures.some((f) => f.includes('skills/no-name/SKILL.md') && f.includes('missing a non-empty "name"')));
    assert.ok(res.failures.some((f) => f.includes('skills/empty-name/SKILL.md') && f.includes('missing a non-empty "name"')));
    assert.ok(res.failures.some((f) => f.includes('skills/quoted-space/SKILL.md') && f.includes('"quoted-space "')));
    assert.ok(res.failures.some((f) => f.includes('skills/foo/SKILL.md') && f.includes('"Foo"')));
    assert.ok(res.failures.some((f) => f.includes('skills/body-hr/SKILL.md') && f.includes('missing YAML frontmatter')));
    assert.ok(res.failures.some((f) => f.includes('skills/body-hr:') && f.includes('disable-model-invocation: true')));
    assert.ok(!res.failures.some((f) => f.includes('double-quoted')));
    assert.ok(!res.failures.some((f) => f.includes('single-quoted')));
    assert.ok(!res.failures.some((f) => f.includes('crlf-skill')));
    assert.ok(!res.failures.some((f) => f.includes('bom-skill')));
  });

  it('fails when skills/ directory is missing', (t) => {
    const dir = makeFixture(t);
    rmSync(join(dir, 'skills'), { recursive: true, force: true });

    const res = checkManifests(dir);
    assert.deepEqual(res.failures, ['skills/ directory is missing']);
    assert.deepEqual(res.warnings, []);
  });

  it('requires both disable-model-invocation and openai.yaml for non-allowlisted skills', (t) => {
    const dir = makeFixture(t, {
      'skills/missing-both/SKILL.md': '---\nname: missing-both\n---\n# missing-both\n',
      'skills/missing-frontmatter-flag/SKILL.md': '---\nname: missing-frontmatter-flag\n---\n# body\n',
      'skills/missing-frontmatter-flag/agents/openai.yaml': OPENAI_YAML_BLOCK,
      'skills/missing-yaml/SKILL.md': '---\nname: missing-yaml\ndisable-model-invocation: true\n---\n# body\n',
      'skills/yaml-allows/SKILL.md': '---\nname: yaml-allows\ndisable-model-invocation: true\n---\n# body\n',
      'skills/yaml-allows/agents/openai.yaml': 'policy:\n  allow_implicit_invocation: true\n',
      'skills/yaml-commented/SKILL.md': '---\nname: yaml-commented\ndisable-model-invocation: true\n---\n# body\n',
      'skills/yaml-commented/agents/openai.yaml': 'policy:\n  # allow_implicit_invocation: false\n',
    });

    const res = checkManifests(dir);
    assert.ok(res.failures.some((f) => f.includes('skills/missing-both:') && f.includes('disable-model-invocation: true')));
    assert.ok(res.failures.some((f) => f.includes('skills/missing-both:') && f.includes('agents/openai.yaml is missing')));
    assert.ok(res.failures.some((f) => f.includes('skills/missing-frontmatter-flag:') && f.includes('disable-model-invocation: true')));
    assert.equal(res.failures.filter((f) => f.includes('skills/missing-frontmatter-flag:')).length, 1);
    assert.ok(res.failures.some((f) => f.includes('skills/missing-yaml:') && f.includes('agents/openai.yaml is missing')));
    assert.equal(res.failures.filter((f) => f.includes('skills/missing-yaml:')).length, 1);
    assert.ok(res.failures.some((f) => f.includes('skills/yaml-allows:') && f.includes('does not set allow_implicit_invocation: false')));
    assert.equal(res.failures.filter((f) => f.includes('skills/yaml-allows:')).length, 1);
    assert.ok(res.failures.some((f) => f.includes('skills/yaml-commented:') && f.includes('does not set allow_implicit_invocation: false')));
    assert.equal(res.failures.filter((f) => f.includes('skills/yaml-commented:')).length, 1);
  });

  it('allows check-limits without both flags but still fails on mismatch', (t) => {
    const cleanDir = makeFixture(t);
    assert.deepEqual(checkManifests(cleanDir).failures, []);

    const bothSetDir = makeFixture(t, {
      'skills/check-limits/SKILL.md': '---\nname: check-limits\ndisable-model-invocation: true\n---\n# ok\n',
      'skills/check-limits/agents/openai.yaml': OPENAI_YAML_BLOCK,
    });
    assert.deepEqual(checkManifests(bothSetDir).failures, []);

    const yamlWithoutFlagDir = makeFixture(t, {
      'skills/check-limits/agents/openai.yaml': OPENAI_YAML_BLOCK,
    });
    const res1 = checkManifests(yamlWithoutFlagDir);
    assert.equal(res1.failures.length, 1);
    assert.match(res1.failures[0], /skills\/check-limits: agents\/openai\.yaml exists but SKILL\.md allows model invocation/);

    const flagWithoutYamlDir = makeFixture(t, {
      'skills/check-limits/SKILL.md': '---\nname: check-limits\ndisable-model-invocation: true\n---\n# mismatch\n',
    });
    const res2 = checkManifests(flagWithoutYamlDir);
    assert.equal(res2.failures.length, 1);
    assert.match(res2.failures[0], /skills\/check-limits: disable-model-invocation is true but agents\/openai\.yaml does not set allow_implicit_invocation: false/);

    const flagWithTrueYamlDir = makeFixture(t, {
      'skills/check-limits/SKILL.md': '---\nname: check-limits\ndisable-model-invocation: true\n---\n# mismatch\n',
      'skills/check-limits/agents/openai.yaml': 'policy:\n  allow_implicit_invocation: true\n',
    });
    const res3 = checkManifests(flagWithTrueYamlDir);
    assert.equal(res3.failures.length, 1);
    assert.match(res3.failures[0], /skills\/check-limits: disable-model-invocation is true but agents\/openai\.yaml does not set allow_implicit_invocation: false/);
  });

  it('warns on linked execution docs over 40,000 bytes without failing exit code and respects exact boundary', (t) => {
    const exactDir = makeFixture(t, {
      'skills/v-mode/exact.md': padToBytes('# exact\n', LINKED_DOC_WARN_BYTES),
    });
    const exactRes = checkManifests(exactDir);
    assert.deepEqual(exactRes.failures, []);
    assert.deepEqual(exactRes.warnings, []);

    const overDir = makeFixture(t, {
      'skills/v-mode/z-big.md': padToBytes('# z\n', LINKED_DOC_WARN_BYTES + 1),
      'skills/v-mode/sub/a%b.md': padToBytes('# 한\n', LINKED_DOC_WARN_BYTES + 5),
      'skills/v-mode/sub/SKILL.md': padToBytes('# nested\n', LINKED_DOC_WARN_BYTES + 2),
    });
    const overRes = checkManifests(overDir);
    assert.deepEqual(overRes.failures, []);
    assert.deepEqual(overRes.warnings, [
      `skills/v-mode/sub/SKILL.md is ${LINKED_DOC_WARN_BYTES + 2} bytes, over ${LINKED_DOC_WARN_BYTES} (consider splitting conditional sections into linked files)`,
      `skills/v-mode/sub/a%b.md is ${LINKED_DOC_WARN_BYTES + 5} bytes, over ${LINKED_DOC_WARN_BYTES} (consider splitting conditional sections into linked files)`,
      `skills/v-mode/z-big.md is ${LINKED_DOC_WARN_BYTES + 1} bytes, over ${LINKED_DOC_WARN_BYTES} (consider splitting conditional sections into linked files)`,
    ]);

    const localCli = runCli(['--root', overDir]);
    assert.equal(localCli.status, 0, localCli.stderr || localCli.stdout);
    assert.match(localCli.stdout, /^WARN skills\/v-mode\/sub\/SKILL\.md is 40002 bytes, over 40000/m);
    assert.match(localCli.stdout, /^WARN skills\/v-mode\/sub\/a%b\.md is 40005 bytes, over 40000/m);
    assert.match(localCli.stdout, /^WARN skills\/v-mode\/z-big\.md is 40001 bytes, over 40000/m);
    assert.match(localCli.stdout, /0 failures, 3 warnings/);
    assert.doesNotMatch(localCli.stdout, /^::warning::/m);

    const ghaCli = runCli(['--root', overDir], { GITHUB_ACTIONS: 'true' });
    assert.equal(ghaCli.status, 0, ghaCli.stderr || ghaCli.stdout);
    assert.match(ghaCli.stdout, /^::warning::skills\/v-mode\/sub\/SKILL\.md is 40002 bytes, over 40000/m);
    assert.match(ghaCli.stdout, /^::warning::skills\/v-mode\/sub\/a%25b\.md is 40005 bytes, over 40000/m);
    assert.match(ghaCli.stdout, /^::warning::skills\/v-mode\/z-big\.md is 40001 bytes, over 40000/m);
  });

  it('enforces SKILL.md 20,000 byte limit at exact boundary and exits 1 via CLI on failure', (t) => {
    const exactPrefix = '---\nname: v-mode\ndisable-model-invocation: true\n---\n# v-mode\n';
    const exactDir = makeFixture(t, {
      'skills/v-mode/SKILL.md': padToBytes(exactPrefix, SKILL_MAX_BYTES),
    });
    const exactRes = checkManifests(exactDir);
    assert.deepEqual(exactRes.failures, []);
    assert.deepEqual(exactRes.warnings, []);

    const overDir = makeFixture(t, {
      'skills/v-mode/SKILL.md': padToBytes(exactPrefix, SKILL_MAX_BYTES + 1),
    });
    const overRes = checkManifests(overDir);
    assert.equal(overRes.failures.length, 1);
    assert.match(overRes.failures[0], /skills\/v-mode\/SKILL\.md is 20001 bytes, over 20000/);
    assert.deepEqual(overRes.warnings, []);

    const failCli = runCli(['--root', overDir]);
    assert.equal(failCli.status, 1);
    assert.match(failCli.stdout, /^FAIL skills\/v-mode\/SKILL\.md is 20001 bytes, over 20000/m);
    assert.match(failCli.stdout, /1 failures, 0 warnings/);
  });

  it('validates plugin.json missing, mismatch, disallowed fields, and --write sync', (t) => {
    const missingDir = makeFixture(t);
    unlinkSync(join(missingDir, 'plugin.json'));
    const missingRes = checkManifests(missingDir);
    assert.ok(missingRes.failures.some((f) => f.includes('plugin.json is missing')));

    const badDir = makeFixture(t, {
      'plugin.json': JSON.stringify({
        ...BASE_PORTABLE_PLUGIN,
        version: '0.0.1',
        extraField: true,
      }, null, 2) + '\n',
    });
    const badRes = checkManifests(badDir);
    assert.ok(badRes.failures.some((f) => f.includes('field "extraField"')));
    assert.ok(badRes.failures.some((f) => f.includes('plugin.json: version is "0.0.1"')));

    const syncCli = runCli(['--root', badDir, '--write']);
    assert.equal(syncCli.status, 0, syncCli.stderr || syncCli.stdout);
    const written = JSON.parse(readFileSync(join(badDir, 'plugin.json'), 'utf8'));
    assert.deepEqual(written, BASE_PORTABLE_PLUGIN);
  });

  it('validates agents/*.md tools YAML flow list with LF, CRLF, and ignores body horizontal rules', (t) => {
    const dir = makeFixture(t, {
      'agents/comma.md': '---\nname: comma\ntools: Read, Grep\n---\n# comma\n',
      'agents/crlf-ok.md': '---\r\nname: crlf-ok\r\ntools: [Read, Grep]\r\n---\r\n# ok\r\n',
      'agents/crlf-bad.md': '---\r\nname: crlf-bad\r\ntools: Read, Grep\r\n---\r\n# bad\r\n',
      'agents/body-hr.md': '# body\n\n---\ntools: Read, Grep\n---\n',
    });

    const res = checkManifests(dir);
    assert.equal(res.failures.length, 2);
    assert.ok(res.failures.some((f) => f.includes('agents/comma.md: tools must be a YAML list')));
    assert.ok(res.failures.some((f) => f.includes('agents/crlf-bad.md: tools must be a YAML list') && !f.includes('\r')));
  });

  it('matches an independent spec oracle across 400 seeded randomized cases (mulberry32 seed 20270102)', (t) => {
    function mulberry32(seed) {
      let a = seed >>> 0;
      return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let x = Math.imul(a ^ (a >>> 15), 1 | a);
        x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
        return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
      };
    }

    const rng = mulberry32(20270102);
    const pick = (list) => list[Math.floor(rng() * list.length)];
    const dir = mkdtempSync(join(tmpdir(), 'vstack-cm-oracle-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    writeFiles(dir, {
      '.claude-plugin/plugin.json': JSON.stringify(BASE_SOURCE_PLUGIN, null, 2) + '\n',
      'plugin.json': JSON.stringify(BASE_PORTABLE_PLUGIN, null, 2) + '\n',
    });

    const nameVariants = [
      'exact',
      'double-quoted',
      'single-quoted',
      'mismatch',
      'missing',
      'empty',
      'quoted-space',
      'case-mismatch',
    ];
    const flagVariants = ['true', 'absent', 'false'];
    const yamlVariants = ['valid', 'missing', 'true', 'commented'];
    const fmVariants = ['present', 'missing', 'body-hr'];

    let zeroFailureCases = 0;

    for (let i = 0; i < 400; i++) {
      const skillsRoot = join(dir, 'skills');
      rmSync(skillsRoot, { recursive: true, force: true });

      const allowlisted = rng() < 0.35;
      const folder = allowlisted ? 'check-limits' : 'sample-skill';
      const fmKind = pick(fmVariants);
      const nameKind = pick(nameVariants);
      const flagKind = pick(flagVariants);
      const yamlKind = pick(yamlVariants);
      const eol = rng() < 0.5 ? '\n' : '\r\n';
      const bom = rng() < 0.35 ? '\uFEFF' : '';
      const nameFirst = rng() < 0.5;

      const fields = [];
      let expectedNameVal = null;
      if (nameKind === 'exact') {
        fields.push(`name: ${folder}`);
        expectedNameVal = folder;
      } else if (nameKind === 'double-quoted') {
        fields.push(`name: "${folder}"`);
        expectedNameVal = folder;
      } else if (nameKind === 'single-quoted') {
        fields.push(`name: '${folder}'`);
        expectedNameVal = folder;
      } else if (nameKind === 'mismatch') {
        fields.push('name: other-skill');
        expectedNameVal = 'other-skill';
      } else if (nameKind === 'empty') {
        fields.push('name: ""');
        expectedNameVal = '';
      } else if (nameKind === 'quoted-space') {
        fields.push(`name: "${folder} "`);
        expectedNameVal = `${folder} `;
      } else if (nameKind === 'case-mismatch') {
        const cased = folder[0].toUpperCase() + folder.slice(1);
        fields.push(`name: ${cased}`);
        expectedNameVal = cased;
      }

      const flagLine = flagKind === 'true'
        ? 'disable-model-invocation: true'
        : flagKind === 'false'
          ? 'disable-model-invocation: false'
          : null;
      if (flagLine) {
        if (nameFirst) fields.push(flagLine);
        else fields.unshift(flagLine);
      }

      let skillContent;
      if (fmKind === 'present') {
        const lines = ['---', ...fields, '---', '', `# ${folder}`, ''];
        skillContent = bom + lines.join(eol);
      } else if (fmKind === 'body-hr') {
        const lines = [`# ${folder}`, '', '---', ...fields, '---', ''];
        skillContent = bom + lines.join(eol);
      } else {
        skillContent = bom + `# ${folder}${eol}`;
      }

      const files = { [`skills/${folder}/SKILL.md`]: skillContent };
      if (yamlKind === 'valid') {
        files[`skills/${folder}/agents/openai.yaml`] = `policy:${eol}  allow_implicit_invocation: false${eol}`;
      } else if (yamlKind === 'true') {
        files[`skills/${folder}/agents/openai.yaml`] = `policy:${eol}  allow_implicit_invocation: true${eol}`;
      } else if (yamlKind === 'commented') {
        files[`skills/${folder}/agents/openai.yaml`] = `policy:${eol}  # allow_implicit_invocation: false${eol}`;
      }
      writeFiles(dir, files);

      const expected = [];
      const hasFrontmatter = fmKind === 'present';
      if (!hasFrontmatter) {
        expected.push(`skills/${folder}/SKILL.md: missing YAML frontmatter`);
      } else if (expectedNameVal === null || expectedNameVal === '') {
        expected.push(`skills/${folder}/SKILL.md: frontmatter is missing a non-empty "name"`);
      } else if (expectedNameVal !== folder) {
        expected.push(`skills/${folder}/SKILL.md: frontmatter name "${expectedNameVal}" does not match folder name "${folder}"`);
      }

      const hidden = hasFrontmatter && flagKind === 'true';
      const hasYaml = yamlKind !== 'missing';
      const blocks = yamlKind === 'valid';

      if (allowlisted) {
        if (hidden && !blocks) {
          expected.push(`skills/${folder}: disable-model-invocation is true but agents/openai.yaml does not set allow_implicit_invocation: false`);
        }
        if (!hidden && hasYaml) {
          expected.push(`skills/${folder}: agents/openai.yaml exists but SKILL.md allows model invocation`);
        }
      } else {
        if (!hidden) {
          expected.push(`skills/${folder}: SKILL.md must set disable-model-invocation: true (not in IMPLICIT_INVOCATION_ALLOWED)`);
        }
        if (!hasYaml) {
          expected.push(`skills/${folder}: agents/openai.yaml is missing (must set allow_implicit_invocation: false)`);
        } else if (!blocks) {
          expected.push(`skills/${folder}: agents/openai.yaml does not set allow_implicit_invocation: false`);
        }
      }

      const actual = checkManifests(dir);
      assert.equal(actual.warnings.length, 0, `case ${i} unexpected warnings`);
      assert.equal(actual.explicitOnly, hidden ? 1 : 0, `case ${i} explicitOnly mismatch`);
      assert.deepEqual(
        actual.failures,
        expected,
        `case ${i} mismatch (${JSON.stringify({ allowlisted, fmKind, nameKind, flagKind, yamlKind, eol: eol === '\n' ? 'LF' : 'CRLF', bom: Boolean(bom), nameFirst })})`,
      );
      if (expected.length === 0) zeroFailureCases++;
    }

    assert.ok(zeroFailureCases > 0, 'oracle suite should exercise passing cases too');
  });
});
