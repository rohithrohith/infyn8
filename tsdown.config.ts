import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'video-player/index': 'src/video-player/index.ts',
    'utils/index': 'src/utils/index.ts',
    'media/index': 'src/media/index.ts',
  },
  format: ['esm', 'cjs'],
  outDir: 'dist',
  unbundle: true,
  // tsconfig.json enables declarationMap for the editor; keep .d.ts.map files out of the package.
  dts: { sourcemap: false },
  clean: true,
  sourcemap: false,
  platform: 'neutral',
  target: 'es2022',
  deps: {
    neverBundle: [/^react(\/|$)/, /^react-dom(\/|$)/, /^zustand(\/|$)/, 'hls.js', /^lucide-react(\/|$)/],
  },
});
