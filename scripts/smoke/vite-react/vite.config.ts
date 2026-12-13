import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig( {
	plugins: [react()],
	// hls.js on its own is ~580 kB; the player loads it lazily, so it lands in a separate chunk.
	build: { chunkSizeWarningLimit: 700 },
} )
