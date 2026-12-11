// GHD-91: commitlint's scope-enum must accept every workspace package and app,
// so a `fix(website): …` commit passes the commit-msg hook without a warning.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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

// The list follows the workspace, so adding a package needs no test edit;
// pin only the app this issue was filed for.
test('the workspace scopes include website', () => {
  assert.ok(workspaceScopes(root).includes('website'), workspaceScopes(root).join(', '));
});

for (const scope of [...workspaceScopes(root), 'storybook', 'skills']) {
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

test('a symlinked package is a scope, as pnpm counts it', () => {
  const dir = fixture('linked', { 'packages/react': true, 'outside/linked': true });
  // A junction on Windows needs no symlink privilege; other systems ignore the type.
  symlinkSync(join(dir, 'outside', 'linked'), join(dir, 'packages', 'linked'), 'junction');
  assert.deepEqual(workspaceScopes(dir).sort(), ['linked', 'react']);
});

test('a hidden folder is not a scope, as pnpm skips it', () => {
  const dir = fixture('hidden', { 'packages/react': true, 'packages/.fixture': true });
  assert.deepEqual(workspaceScopes(dir), ['react']);
});
