// Consumer smoke tests. Run with `npm run smoke`, which builds the package first.
// Packs the package, copies each app in scripts/smoke/ to a temporary directory (outside the repo, so
// nothing resolves from the root node_modules), installs the tarball plus hls.js there and runs the
// app's production build: a strict type-check against the published declarations plus a bundle.
// Pass app names to run only those: `npm run smoke -- next-app`.
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const SMOKE_DIR = import.meta.dirname
const ROOT = join( SMOKE_DIR, '..', '..' )
const APPS = readdirSync( SMOKE_DIR, { withFileTypes: true } )
	.filter( ( entry ) => entry.isDirectory() )
	.map( ( entry ) => entry.name )

// npm sets npm_execpath to its CLI script; running it with node avoids a shell (and npm.cmd on Windows).
const NPM_CLI = process.env.npm_execpath
if ( !NPM_CLI ) {
	console.error( 'smoke: run this through `npm run smoke`.' )
	process.exit( 1 )
}

// The apps decide NODE_ENV themselves: an inherited "production" skips devDependencies on install, and
// `next build` refuses an inherited "development".
const { NODE_ENV: _, ...env } = process.env

// Returns stdout when `capture` is set; otherwise the output streams to the console.
const npm = ( args, cwd, { capture = false } = {} ) => {
	const stdio = [ 'ignore', capture ? 'pipe' : 'inherit', 'inherit' ]
	const result = spawnSync( process.execPath, [ NPM_CLI, ...args ], { cwd, env, stdio, encoding: 'utf8' } )
	if ( result.status !== 0 ) throw new Error( `npm ${args.join( ' ' )} failed in ${cwd}` )
	return result.stdout
}

const selected = process.argv.slice( 2 )
const unknown = selected.filter( ( app ) => !APPS.includes( app ) )
if ( unknown.length > 0 ) {
	console.error( `smoke: unknown app(s) ${unknown.join( ', ' )}; available: ${APPS.join( ', ' )}` )
	process.exit( 1 )
}

const workDir = mkdtempSync( join( tmpdir(), 'infyn8-smoke-' ) )
const failed = []

try {
	// npm 12 prints an object keyed by package name; older versions print an array.
	const packed = JSON.parse( npm( [ 'pack', '--json', '--pack-destination', workDir ], ROOT, { capture: true } ) )
	const [ { filename } ] = Array.isArray( packed ) ? packed : Object.values( packed )
	const tarball = join( workDir, filename )
	console.log( `smoke: packed ${filename}` )

	for ( const app of selected.length > 0 ? selected : APPS ) {
		const appDir = join( workDir, app )
		cpSync( join( SMOKE_DIR, app ), appDir, { recursive: true, filter: ( source ) => !/[\\/](node_modules|dist|\.next)$/.test( source ) } )

		try {
			console.log( `smoke: ${app}: installing` )
			// npm's default peer handling, whatever the local npmrc says: zustand comes in as a peer, and a
			// peer range conflict fails the install.
			npm( [ 'install', tarball, 'hls.js', '--legacy-peer-deps=false', '--no-audit', '--no-fund' ], appDir )
			console.log( `smoke: ${app}: building` )
			npm( [ 'run', 'build' ], appDir )
			console.log( `smoke: ${app}: ok` )
		} catch ( error ) {
			console.error( `smoke: ${app}: ${error.message}` )
			failed.push( app )
		}
	}
} finally {
	rmSync( workDir, { recursive: true, force: true } )
}

if ( failed.length > 0 ) {
	console.error( `smoke: failed: ${failed.join( ', ' )}` )
	process.exit( 1 )
}
