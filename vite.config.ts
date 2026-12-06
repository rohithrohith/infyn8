import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    // The playground lives under docs/ and would otherwise pick up docs/node_modules copies, and a second React.
    dedupe: ['react', 'react-dom', 'lucide-react'],
    // The playground imports the library by its public names; point them at the source.
    alias: [
      { find: /^@infyn8\/react\/video-player\/styles\.css$/, replacement: fileURLToPath(new URL('./src/styles/video-player.scss', import.meta.url)) },
      { find: /^@infyn8\/react\/video-player$/, replacement: fileURLToPath(new URL('./src/video-player/index.ts', import.meta.url)) },
      { find: /^@infyn8\/react$/, replacement: fileURLToPath(new URL('./src/index.ts', import.meta.url)) },
    ],
  },
  build: {
    outDir: 'demo-dist',
    rollupOptions: {
      input: {
        playground: 'index.html',
        plain: 'plain.html',
      },
    },
  },
})
