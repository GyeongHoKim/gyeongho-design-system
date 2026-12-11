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

// The scopes the history uses; the config must keep accepting them.
test('the workspace scopes include every package and app', () => {
  assert.deepEqual(
    new Set(workspaceScopes(root)),
    new Set([
      'icons',
      'react',
      'react-native',
      'sketch-core',
      'tokens',
      'tsconfig',
      'web-components',
      'storybook-react',
      'storybook-react-native',
      'storybook-web-components',
      'website',
    ]),
  );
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
  symlinkSync(join(dir, 'outside', 'linked'), join(dir, 'packages', 'linked'), 'dir');
  assert.deepEqual(workspaceScopes(dir).sort(), ['linked', 'react']);
});

test('a hidden folder is not a scope, as pnpm skips it', () => {
  const dir = fixture('hidden', { 'packages/react': true, 'packages/.fixture': true });
  assert.deepEqual(workspaceScopes(dir), ['react']);
});
