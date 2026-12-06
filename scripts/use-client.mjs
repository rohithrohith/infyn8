// Prepends "use client" to the client entries. Run by `npm run build` after tsup: tsup's
// banner can't do it, because the treeshake (Rollup) pass drops module-level directives.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const DIRECTIVE = '"use client";\n'
export const CLIENT_ENTRIES = [ 'dist/video-player/index.js', 'dist/video-player/index.cjs' ]

if ( import.meta.url === pathToFileURL( process.argv[1] ).href ) {
	for ( const file of CLIENT_ENTRIES ) {
		const code = readFileSync( file, 'utf8' )
		if ( code.startsWith( DIRECTIVE ) ) continue
		writeFileSync( file, DIRECTIVE + code )

		// One line was added above the code, so the source map shifts by one (empty) line.
		const map = JSON.parse( readFileSync( `${file}.map`, 'utf8' ) )
		map.mappings = `;${map.mappings}`
		writeFileSync( `${file}.map`, JSON.stringify( map ) )
	}
}
