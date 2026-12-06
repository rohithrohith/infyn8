// Checks the built package. Run after `npm run build`.
// The client entries (the files with React components) start with the "use client" directive.
import { existsSync, readFileSync } from 'node:fs'

import { CLIENT_ENTRIES, DIRECTIVE } from './use-client.mjs'

const missing = CLIENT_ENTRIES.filter( ( file ) =>
	!existsSync( file ) || !readFileSync( file, 'utf8' ).startsWith( DIRECTIVE ),
)

if ( missing.length > 0 ) {
	for ( const file of missing ) console.error( `${file}: does not start with ${DIRECTIVE.trim()}` )
	console.error( 'check:package: client entries must start with "use client"; run `npm run build` first.' )
	process.exit( 1 )
}

console.log( `check:package: ${CLIENT_ENTRIES.length} client entries start with "use client".` )
