import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'dom/index': 'src/dom/index.ts',
  },
  format: ['esm', 'cjs'],
  // tsdown's dts generation (rolldown-plugin-dts) doesn't yet support
  // TypeScript 7, so the build script emits declarations with
  // `tsc --emitDeclarationOnly` instead.
  dts: false,
  sourcemap: true,
});
