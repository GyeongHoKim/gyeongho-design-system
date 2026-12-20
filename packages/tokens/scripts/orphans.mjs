// Lists ref tokens that no sys or comp token points at, in either theme.
// The palette keeps unused steps on purpose, so a non-empty list is fine.
//
//   pnpm --filter @ghds/tokens orphans

import { loadTheme, referencesIn, THEMES } from '../test/helpers/token-source.ts';

const referenced = new Set();
for (const theme of THEMES) {
  for (const value of loadTheme(theme).values()) {
    for (const ref of referencesIn(value)) {
      referenced.add(ref);
    }
  }
}

const orphans = [...loadTheme('light').keys()].filter(
  (tokenPath) => tokenPath.startsWith('ref.') && !referenced.has(tokenPath),
);

console.log(`${orphans.length} orphan ref token(s)`);
for (const tokenPath of orphans) {
  console.log(`  ${tokenPath}`);
}
