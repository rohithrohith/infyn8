import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  outDir: 'dist',
  dts: true,
  clean: true,
  minify: false,
  sourcemap: true,
  external: ['react', 'react-dom'],
  target: 'es2022',
  splitting: false,
  treeshake: true,
});
