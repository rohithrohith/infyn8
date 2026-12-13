// Checks the built package. Run after `npm run build`.
// The client entries (the files with React components) start with the "use client" directive, and
// every other built file uses only React APIs that also work in server components.
// package.json has the metadata that publishing relies on (npm provenance needs the repository).
// zustand: the peer range accepts v4 and v5, and the built code imports only the zustand entries that
// need no extra package on either (v5's `zustand/traditional` needs `use-sync-external-store`).
// No source maps: they'd embed the whole TypeScript source, and the built code is unminified.
// Externals: the built code imports only the peers and lucide-react; hls.js only through the lazy
// `import('hls.js')`, so apps without HLS sources never load it.
import { existsSync, readFileSync, readdirSync } from 'node:fs'

import { CLIENT_ENTRIES, DIRECTIVE } from './use-client.mjs'

const REPOSITORY_URL = 'git+https://github.com/rohithrohith/infyn8.git'
const ZUSTAND_ENTRIES = [ 'zustand', 'zustand/vanilla', 'zustand/react/shallow' ]
const STATIC_EXTERNALS = [ 'react', 'react-dom', 'zustand', 'lucide-react' ]
// React APIs a file without "use client" may use: they work in server components too. The shared
// chunk stays directive-free so the root entry (configurePlayer, logger) can run on the server.
const SERVER_SAFE_REACT_APIS = [ 'isValidElement' ]

// The React APIs a built file uses that need "use client": every name imported from `react`
// (ESM) or read off the `require('react')` binding (CJS), plus any react-dom or JSX runtime import.
const clientReactApis = ( code ) => {
	const apis = new Set()
	for ( const [ , module ] of code.matchAll( /(?:from |require\()['"](react-dom[^'"]*|react\/jsx-runtime)['"]/g ) ) apis.add( module )
	for ( const [ , names ] of code.matchAll( /import\s*\{([^}]*)\}\s*from\s*['"]react['"]/g ) ) {
		for ( const name of names.split( ',' ) ) apis.add( name.trim().split( /\s+as\s+/ )[0] )
	}
	for ( const [ , binding ] of code.matchAll( /(\w+) = (?:__toESM\()?require\(['"]react['"]\)/g ) ) {
		for ( const [ , name ] of code.matchAll( new RegExp( `\\b${binding}\\.(\\w+)`, 'g' ) ) ) apis.add( name )
	}
	if ( /import\s+(?:\*\s+as\s+)?\w+\s+from\s*['"]react['"]/.test( code ) ) apis.add( 'default/namespace import' )
	return [ ...apis ].filter( ( api ) => api && !SERVER_SAFE_REACT_APIS.includes( api ) )
}

const errors = CLIENT_ENTRIES
	.filter( ( file ) => !existsSync( file ) || !readFileSync( file, 'utf8' ).startsWith( DIRECTIVE ) )
	.map( ( file ) => `${file}: does not start with ${DIRECTIVE.trim()} (run \`npm run build\` first)` )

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

const builtFiles = distFiles.filter( ( file ) => /\.c?js$/.test( file ) )
for ( const file of builtFiles ) {
	const code = readFileSync( file, 'utf8' )
	for ( const [ , specifier ] of code.matchAll( /(?:from |require\()['"]([^'".][^'"]*)['"]/g ) ) {
		const name = specifier.split( '/' )[0]
		if ( !STATIC_EXTERNALS.includes( name ) ) errors.push( `${file}: statically imports ${specifier}; only ${STATIC_EXTERNALS.join( ', ' )} may be (hls.js loads lazily)` )
	}
	for ( const [ , entry ] of code.matchAll( /(?:from |require\()['"](zustand[^'"]*)['"]/g ) ) {
		if ( !ZUSTAND_ENTRIES.includes( entry ) ) errors.push( `${file}: imports ${entry}, which zustand 5 can't load without an extra package` )
	}
	if ( !CLIENT_ENTRIES.includes( file ) ) {
		for ( const api of clientReactApis( code ) ) {
			errors.push( `${file}: uses React ${api} but has no "use client"; keep it out of shared chunks or add the file to CLIENT_ENTRIES` )
		}
	}
}

if ( errors.length > 0 ) {
	for ( const error of errors ) console.error( error )
	console.error( 'check:package failed.' )
	process.exit( 1 )
}

console.log( `check:package: ${CLIENT_ENTRIES.length} client entries start with "use client"; shared chunks are server-safe; package.json metadata ok; zustand 4 and 5 supported; no source maps; only ${STATIC_EXTERNALS.join( ', ' )} imported statically.` )
