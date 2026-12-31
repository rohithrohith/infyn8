// Checks the published declarations. Run after `npm run build`.
// 1. No declaration file mentions an internal store type.
// 2. public-types.fixture.ts, a consumer of '@infyn8/react', '@infyn8/react/video-player', '@infyn8/react/utils' and '@infyn8/react/media',
//    type-checks against dist/.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const FORBIDDEN = /zustand|VideoPlayerStoreState|StoreApi/
const DECLARATION = /\.d\.c?ts$/

const files = readdirSync( 'dist', { recursive: true } )
	.map( String )
	.filter( ( file ) => DECLARATION.test( file ) )
	.map( ( file ) => join( 'dist', file ) )

if ( files.length === 0 ) {
	console.error( 'check:types-public: no declaration files in dist/; run `npm run build` first.' )
	process.exit( 1 )
}

const hits = files.flatMap( ( file ) =>
	readFileSync( file, 'utf8' )
		.split( '\n' )
		.map( ( line, index ) => ( { file, line: index + 1, text: line.trim() } ) )
		.filter( ( { text } ) => FORBIDDEN.test( text ) ),
)

if ( hits.length > 0 ) {
	for ( const { file, line, text } of hits ) console.error( `${file}:${line}: ${text}` )
	console.error( `check:types-public: ${hits.length} internal type reference(s) in the public declarations.` )
	process.exit( 1 )
}

console.log( `check:types-public: ${files.length} declaration files are free of internal store types.` )

// The package imports itself by name: TypeScript resolves it through package.json `exports`, i.e. to dist/.
try {
	execFileSync( process.execPath, [
		'node_modules/typescript/bin/tsc',
		'-p', 'scripts/tsconfig.public-types.json',
	], { stdio: 'inherit' } )
} catch {
	console.error( 'check:types-public: scripts/public-types.fixture.ts does not type-check against the published declarations.' )
	process.exit( 1 )
}

console.log( 'check:types-public: public-types.fixture.ts type-checks against @infyn8/react, /video-player, /utils and /media.' )
