// GHD-91: commitlint's scope-enum must accept every workspace package and app,
// so a `fix(website): …` commit passes the commit-msg hook without a warning.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { workspaceScopes } from '../commitlint.config.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cli = join(root, 'node_modules', '@commitlint', 'cli', 'cli.js');

// Run the commitlint CLI through Node itself, not a `pnpm` shim, so the
// suite also runs where pnpm is a `.cmd` file (Windows).
function commitlint(message) {
  const result = spawnSync(process.execPath, [cli], {
    cwd: root,
    input: `${message}\n`,
    encoding: 'utf8',
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

const packageFolders = ['packages', 'apps'].flatMap((dir) =>
  readdirSync(join(root, dir), { withFileTypes: true })
    .filter((entry) => existsSync(join(root, dir, entry.name, 'package.json')))
    .map((entry) => entry.name),
);

for (const scope of [...packageFolders, 'storybook', 'skills']) {
  test(`fix(${scope}) passes commitlint with no warning`, () => {
    const { status, output } = commitlint(`fix(${scope}): correct a thing`);
    assert.equal(status, 0, output);
    assert.doesNotMatch(output, /scope-enum/, output);
  });
}

test('an unknown scope still warns', () => {
  const { status, output } = commitlint('fix(not-a-package): correct a thing');
  assert.equal(status, 0, output);
  assert.match(output, /scope-enum/);
});

const fixtures = mkdtempSync(join(tmpdir(), 'ghd-91-'));
after(() => rmSync(fixtures, { recursive: true, force: true }));

function fixture(name, folders) {
  const dir = join(fixtures, name);
  for (const [path, manifest] of Object.entries(folders)) {
    mkdirSync(join(dir, path), { recursive: true });
    if (manifest) writeFileSync(join(dir, path, 'package.json'), '{}');
  }
  return dir;
}

test('a folder left without a package.json is not a scope', () => {
  const dir = fixture('leftover', { 'packages/react': true, 'apps/old-app': false });
  assert.deepEqual(workspaceScopes(dir), ['react']);
});

test('a checkout without apps/ still reads the package scopes', () => {
  const dir = fixture('sparse', { 'packages/react': true });
  assert.deepEqual(workspaceScopes(dir), ['react']);
});
