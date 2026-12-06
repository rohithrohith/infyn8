import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig( {
	resolve: {
		alias: [
			{ find: /^@infyn8\/react\/video-player\/styles\.css$/, replacement: fileURLToPath( new URL( './src/styles/video-player.scss', import.meta.url ) ) },
			{ find: /^@infyn8\/react\/video-player$/, replacement: fileURLToPath( new URL( './src/video-player/index.ts', import.meta.url ) ) },
			{ find: /^@infyn8\/react$/, replacement: fileURLToPath( new URL( './src/index.ts', import.meta.url ) ) },
		],
	},
	test: {
		environment: 'jsdom',
		include: ['src/**/*.test.{ts,tsx}'],
		exclude: ['node_modules', 'dist', 'demo-dist', 'docs'],
		setupFiles: ['src/test/setup.ts'],
		coverage: {
			provider: 'v8',
			include: ['src/**/*.{ts,tsx}'],
			exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx', 'src/App.tsx'],
		},
	},
} )
