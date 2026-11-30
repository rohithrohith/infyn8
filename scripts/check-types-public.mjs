// Fails when a published declaration file mentions an internal store type. Run after `npm run build`.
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
