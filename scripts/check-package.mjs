// Checks the built package. Run after `npm run build`.
// Every built file that uses a client React API starts with the "use client" directive, and no other
// file does, so the root entry and the framework-free modules stay usable in server components.
// The non-React entries (dist/utils/, dist/media/) import no React, react-dom, zustand or lucide-react at all.
// package.json has the metadata that publishing relies on (npm provenance needs the repository).
// zustand: the peer range accepts v4 and v5, and the built code imports only the zustand entries that
// need no extra package on either (v5's `zustand/traditional` needs `use-sync-external-store`).
// No source maps: they'd embed the whole TypeScript source, and the built code is unminified.
// Externals: the built code imports only the peers and lucide-react; hls.js only through the lazy
// `import('hls.js')`, so apps without HLS sources never load it.
import { existsSync, readFileSync, readdirSync } from 'node:fs'

import { DIRECTIVE, builtFiles, clientReactApis } from './use-client.mjs'

const REPOSITORY_URL = 'git+https://github.com/rohithrohith/infyn8.git'
const ZUSTAND_ENTRIES = [ 'zustand', 'zustand/vanilla', 'zustand/react/shallow' ]
const STATIC_EXTERNALS = [ 'react', 'react-dom', 'zustand', 'lucide-react' ]
const NON_REACT_DIRS = [ 'dist/utils/', 'dist/media/' ]
const NON_REACT_FORBIDDEN = [ 'react', 'react-dom', 'zustand', 'lucide-react' ]

if ( !existsSync( 'dist' ) ) {
	console.error( 'check:package: no dist/; run `npm run build` first.' )
	process.exit( 1 )
}

const errors = []

const pkg = JSON.parse( readFileSync( 'package.json', 'utf8' ) )
if ( pkg.license !== 'MIT' ) errors.push( 'package.json: license must be "MIT"' )
if ( !pkg.engines?.node ) errors.push( 'package.json: engines.node is missing' )
if ( pkg.repository?.url !== REPOSITORY_URL ) errors.push( `package.json: repository.url must be ${REPOSITORY_URL}` )
if ( pkg.publishConfig?.provenance !== true ) errors.push( 'package.json: publishConfig.provenance must be true' )

const zustandRange = pkg.peerDependencies?.zustand ?? ''
for ( const major of [ 4, 5 ] ) {
	if ( !zustandRange.split( '||' ).some( ( range ) => range.trim().startsWith( `^${major}.` ) ) ) {
		errors.push( `package.json: peerDependencies.zustand must accept zustand ${major}` )
	}
}

const distFiles = readdirSync( 'dist', { recursive: true } )
	.map( ( file ) => `dist/${file.replaceAll( '\\', '/' )}` )
for ( const file of distFiles.filter( ( file ) => file.endsWith( '.map' ) ) ) {
	errors.push( `${file}: source maps must not be published` )
}

let clientFiles = 0
const files = builtFiles()
for ( const file of files ) {
	const code = readFileSync( file, 'utf8' )
	for ( const [ , specifier ] of code.matchAll( /(?:from |require\()['"]([^'".][^'"]*)['"]/g ) ) {
		const name = specifier.split( '/' )[0]
		if ( !STATIC_EXTERNALS.includes( name ) ) errors.push( `${file}: statically imports ${specifier}; only ${STATIC_EXTERNALS.join( ', ' )} may be (hls.js loads lazily)` )
	}
	for ( const [ , entry ] of code.matchAll( /(?:from |require\()['"](zustand[^'"]*)['"]/g ) ) {
		if ( !ZUSTAND_ENTRIES.includes( entry ) ) errors.push( `${file}: imports ${entry}, which zustand 5 can't load without an extra package` )
	}
	const apis = clientReactApis( code )
	const hasDirective = code.startsWith( DIRECTIVE )
	if ( NON_REACT_DIRS.some( ( dir ) => file.startsWith( dir ) ) ) {
		for ( const [ , specifier ] of code.matchAll( /(?:from |import\(?|require\()\s*['"]([^'"]+)['"]/g ) ) {
			if ( NON_REACT_FORBIDDEN.includes( specifier.split( '/' )[0] ) ) errors.push( `${file}: imports ${specifier}; the non-React entries must not import ${NON_REACT_FORBIDDEN.join( ', ' )}` )
		}
		if ( hasDirective ) errors.push( `${file}: starts with ${DIRECTIVE.trim()} but the non-React entries must stay server-safe` )
	}
	if ( apis.length > 0 ) {
		clientFiles++
		if ( !hasDirective ) errors.push( `${file}: uses React ${apis.join( ', ' )} but does not start with ${DIRECTIVE.trim()}` )
	} else if ( hasDirective ) {
		errors.push( `${file}: starts with ${DIRECTIVE.trim()} but uses no client React API; it must stay server-safe` )
	}
}

if ( errors.length > 0 ) {
	for ( const error of errors ) console.error( error )
	console.error( 'check:package failed.' )
	process.exit( 1 )
}

console.log( `check:package: ${clientFiles} of ${files.length} built files use client React APIs and start with "use client", the rest have no directive; /utils and /media import no React or peers; package.json metadata ok; zustand 4 and 5 supported; no source maps; only ${STATIC_EXTERNALS.join( ', ' )} imported statically.` )
