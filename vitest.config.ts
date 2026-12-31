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
			{ find: /^@infyn8\/react\/utils$/, replacement: fileURLToPath( new URL( './src/utils/index.ts', import.meta.url ) ) },
			{ find: /^@infyn8\/react\/media$/, replacement: fileURLToPath( new URL( './src/media/index.ts', import.meta.url ) ) },
			{ find: /^@infyn8\/react$/, replacement: fileURLToPath( new URL( './src/index.ts', import.meta.url ) ) },
		],
	},
	test: {
		environment: 'jsdom',
		setupFiles: ['src/test/setup.ts'],
		// The playground tests need docs/node_modules (its tsconfig extends @docusaurus/tsconfig), so the
		// release workflow, which installs only the library, runs `--project lib`.
		projects: [
			{ extends: true, test: { name: 'lib', include: ['src/**/*.test.{ts,tsx}'] } },
			{ extends: true, test: { name: 'playground', include: ['docs/src/playground/**/*.test.{ts,tsx}'] } },
		],
		coverage: {
			provider: 'v8',
			include: ['src/**/*.{ts,tsx}'],
			exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/dev/**'],
		},
	},
} )