import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'video-player/index': 'src/video-player/index.ts',
  },
  format: ['esm', 'cjs'],
  outDir: 'dist',
  dts: true,
  clean: true,
  minify: false,
  sourcemap: false,
  external: ['react', 'react-dom', 'zustand', 'hls.js'],
  target: 'es2022',
  splitting: true,
  treeshake: true,
});
