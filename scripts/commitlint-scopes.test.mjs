// GHD-91: commitlint's scope-enum must accept every workspace package and app,
// so a `fix(website): …` commit passes the commit-msg hook without a warning.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function commitlint(message) {
  const result = spawnSync('pnpm', ['exec', 'commitlint'], {
    cwd: root,
    input: `${message}\n`,
    encoding: 'utf8',
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

const workspaceScopes = ['packages', 'apps'].flatMap((dir) =>
  readdirSync(join(root, dir), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name),
);

for (const scope of [...workspaceScopes, 'storybook', 'skills']) {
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
