import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig( {
	// docs/src/playground sits under the Docusaurus tsconfig, whose `jsx: preserve` would leave JSX untransformed.
	oxc: { jsx: { runtime: 'automatic' } },
	resolve: {
		// The playground would otherwise pick up docs/node_modules copies (and through lucide, a second React)
		// next to the root ones the library uses.
		dedupe: ['react', 'react-dom', 'lucide-react'],
		alias: [
			{ find: /^@infyn8\/react\/video-player\/styles\.css$/, replacement: fileURLToPath( new URL( './src/styles/video-player.scss', import.meta.url ) ) },
			{ find: /^@infyn8\/react\/video-player$/, replacement: fileURLToPath( new URL( './src/video-player/index.ts', import.meta.url ) ) },
			{ find: /^@infyn8\/react$/, replacement: fileURLToPath( new URL( './src/index.ts', import.meta.url ) ) },
		],
	},
	test: {
		environment: 'jsdom',
		include: ['src/**/*.test.{ts,tsx}', 'docs/src/playground/**/*.test.{ts,tsx}'],
		exclude: ['**/node_modules/**', 'dist', 'demo-dist'],
		setupFiles: ['src/test/setup.ts'],
		coverage: {
			provider: 'v8',
			include: ['src/**/*.{ts,tsx}'],
			exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx', 'src/App.tsx'],
		},
	},
} )
