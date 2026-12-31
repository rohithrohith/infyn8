// Prepends "use client" to every built file that uses a client React API. Run by `npm run build`
// after tsdown: a banner can't do it, because the bundler drops module-level directives, and with
// per-module output only the files that need it may carry it (the rest stay server-safe).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const DIRECTIVE = '"use client";\n'
// React APIs a file without "use client" may use: they work in server components too.
export const SERVER_SAFE_REACT_APIS = [ 'isValidElement' ]

// The React APIs a built file uses that need "use client": every name imported from `react`
// (ESM) or read off the `require('react')` binding (CJS), plus any react-dom or JSX runtime import.
export const clientReactApis = ( code ) => {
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

export const builtFiles = () => readdirSync( 'dist', { recursive: true } )
	.map( ( file ) => `dist/${file.replaceAll( '\\', '/' )}` )
	.filter( ( file ) => /\.c?js$/.test( file ) )

if ( import.meta.url === pathToFileURL( process.argv[1] ).href ) {
	for ( const file of builtFiles() ) {
		const code = readFileSync( file, 'utf8' )
		if ( code.startsWith( DIRECTIVE ) || clientReactApis( code ).length === 0 ) continue
		writeFileSync( file, DIRECTIVE + code )
	}
}
