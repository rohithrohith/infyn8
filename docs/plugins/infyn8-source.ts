import path from 'node:path'
import type { LoadContext, Plugin } from '@docusaurus/types'

/**
 * Points `@infyn8/react` imports at the library source in ../src, so live
 * examples always render the current code instead of a published build.
 */
export default function infyn8SourcePlugin( { siteDir }: LoadContext ): Plugin {
	const librarySrc = path.resolve( siteDir, '../src' )

	return {
		name: 'infyn8-source',
		configureWebpack() {
			return {
				// Prepended so files in ../src resolve react, zustand, etc. from docs/node_modules
				// first; a second copy of React from the root node_modules would break hooks.
				mergeStrategy: { 'resolve.modules': 'prepend' },
				module: {
					// The root package.json only lists "**/*.css" as side effects, so without this
					// webpack drops the aliased styles.css → video-player.scss import as unused.
					rules: [{ test: /\.scss$/, include: librarySrc, sideEffects: true }],
				},
				resolve: {
					modules: [path.resolve( siteDir, 'node_modules' )],
					alias: {
						'@infyn8/react/video-player/styles.css$': path.join( librarySrc, 'styles/video-player.scss' ),
						'@infyn8/react/video-player$': path.join( librarySrc, 'video-player/index.ts' ),
						'@infyn8/react/utils$': path.join( librarySrc, 'utils/index.ts' ),
						'@infyn8/react/media$': path.join( librarySrc, 'media/index.ts' ),
						'@infyn8/react$': path.join( librarySrc, 'index.ts' ),
					},
				},
			}
		},
	}
}
