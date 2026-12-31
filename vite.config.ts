import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    // The dev page imports the library by its public names; point them at the source.
    alias: [
      { find: /^@infyn8\/react\/video-player\/styles\.css$/, replacement: fileURLToPath(new URL('./src/styles/video-player.scss', import.meta.url)) },
      { find: /^@infyn8\/react\/video-player$/, replacement: fileURLToPath(new URL('./src/video-player/index.ts', import.meta.url)) },
      { find: /^@infyn8\/react\/utils$/, replacement: fileURLToPath(new URL('./src/utils/index.ts', import.meta.url)) },
      { find: /^@infyn8\/react\/media$/, replacement: fileURLToPath(new URL('./src/media/index.ts', import.meta.url)) },
      { find: /^@infyn8\/react$/, replacement: fileURLToPath(new URL('./src/index.ts', import.meta.url)) },
    ],
  },
})
