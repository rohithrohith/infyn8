// Checks the built package. Run after `npm run build`.
// The client entries (the files with React components) start with the "use client" directive.
// package.json has the metadata that publishing relies on (npm provenance needs the repository).
import { existsSync, readFileSync } from 'node:fs'

import { CLIENT_ENTRIES, DIRECTIVE } from './use-client.mjs'

const REPOSITORY_URL = 'git+https://github.com/rohithrohith/infyn8.git'

const errors = CLIENT_ENTRIES
	.filter( ( file ) => !existsSync( file ) || !readFileSync( file, 'utf8' ).startsWith( DIRECTIVE ) )
	.map( ( file ) => `${file}: does not start with ${DIRECTIVE.trim()} (run \`npm run build\` first)` )

const pkg = JSON.parse( readFileSync( 'package.json', 'utf8' ) )
if ( pkg.license !== 'MIT' ) errors.push( 'package.json: license must be "MIT"' )
if ( !pkg.engines?.node ) errors.push( 'package.json: engines.node is missing' )
if ( pkg.repository?.url !== REPOSITORY_URL ) errors.push( `package.json: repository.url must be ${REPOSITORY_URL}` )
if ( pkg.publishConfig?.provenance !== true ) errors.push( 'package.json: publishConfig.provenance must be true' )

if ( errors.length > 0 ) {
	for ( const error of errors ) console.error( error )
	console.error( 'check:package failed.' )
	process.exit( 1 )
}

console.log( `check:package: ${CLIENT_ENTRIES.length} client entries start with "use client"; package.json metadata ok.` )
