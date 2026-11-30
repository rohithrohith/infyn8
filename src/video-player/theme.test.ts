/// <reference types="node" />
/// <reference types="vite/client" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createLogger, type LogEntry } from '../shared/logger'
import { DEFAULT_THEME, THEME_CSS_VARS, themeToCssVars, type VideoPlayerTheme, type VideoPlayerThemeToken } from './theme'

const normalize = ( text: string ) => text.replace( /\r\n/g, '\n' )

// Read from disk: Vitest's CSS handling turns `.scss?raw` imports into empty strings.
const STYLESHEETS = ['../styles/_components.scss', '../styles/video-player.scss']
	.map( ( path ) => normalize( readFileSync( new URL( path, import.meta.url ), 'utf8' ) ) )

// `--infyn8-x: value;` declarations inside the stylesheets' top-level `:root { ... }` blocks.
function rootDeclarations (): Map<string, string> {
	const declarations = new Map<string, string>()
	for ( const sheet of STYLESHEETS ) {
		for ( const [, block] of sheet.matchAll( /^:root \{\n([\s\S]*?)^\}/gm ) ) {
			for ( const [, name, value] of block.matchAll( /^ {2}(--infyn8-[\w-]+):\s*(.+);$/gm ) ) {
				declarations.set( name, value )
			}
		}
	}
	return declarations
}

const tokens = Object.keys( THEME_CSS_VARS ) as VideoPlayerThemeToken[]

describe( 'theme tokens', () => {
	it( 'map 1:1 to distinct --infyn8-* variables', () => {
		const vars = Object.values( THEME_CSS_VARS )
		expect( new Set( vars ).size ).toBe( vars.length )

		const theme = Object.fromEntries( tokens.map( ( token ) => [token, `value-of-${token}`] ) ) as Record<VideoPlayerThemeToken, string>
		expect( themeToCssVars( theme ) ).toEqual(
			Object.fromEntries( tokens.map( ( token ) => [THEME_CSS_VARS[token], `value-of-${token}`] ) )
		)
	} )

	it( 'every variable is read by the stylesheet', () => {
		const css = STYLESHEETS.join( '\n' )
		for ( const variable of Object.values( THEME_CSS_VARS ) ) {
			expect( css, variable ).toContain( `var(${variable}` )
		}
	} )

	it( 'DEFAULT_THEME matches the stylesheet defaults', () => {
		const declared = rootDeclarations()
		const accentFollowers: VideoPlayerThemeToken[] = ['timelineProgress', 'timelineThumb', 'sliderFill', 'sliderThumb']
		const css = STYLESHEETS.join( '\n' )

		for ( const [token, value] of Object.entries( DEFAULT_THEME ) as Array<[VideoPlayerThemeToken, string]> ) {
			const variable = THEME_CSS_VARS[token]
			if ( accentFollowers.includes( token ) ) {
				// Declaring these would stop them following the accent; the default is the fallback.
				expect( declared.has( variable ), variable ).toBe( false )
				expect( css, variable ).toContain( `var(${variable}, var(--infyn8-accent, ${value}))` )
			} else {
				expect( declared.get( variable ), variable ).toBe( value )
			}
		}
	} )

	it( 'leaves accent, controlsBlur and fontFamily unset in the stylesheet', () => {
		const declared = rootDeclarations()
		for ( const token of ['accent', 'controlsBlur', 'fontFamily'] as const ) {
			expect( declared.has( THEME_CSS_VARS[token] ) ).toBe( false )
		}
	} )

	it( 'every other --infyn8-* variable is a caption variable or --infyn8-internal-*', () => {
		const themeVars = new Set<string>( Object.values( THEME_CSS_VARS ) )
		const sources = [
			...STYLESHEETS,
			// Tests are left out: they use made-up names on purpose.
			...Object.values( import.meta.glob<string>( ['../**/*.{ts,tsx}', '!../**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true } ) ).map( normalize ),
		]
		const names = new Set( sources.flatMap( ( source ) => source.match( /--infyn8-[\w-]+/g ) ?? [] ) )

		const stray = [...names].filter( ( name ) =>
			!themeVars.has( name ) && !name.startsWith( '--infyn8-caption-' ) && !name.startsWith( '--infyn8-internal-' )
		)
		expect( stray ).toEqual( [] )
	} )
} )

describe( 'themeToCssVars', () => {
	it( 'emits only the tokens that are set', () => {
		expect( themeToCssVars( { accent: '#e11d48', radius: '', text: undefined } ) ).toEqual( { '--infyn8-accent': '#e11d48' } )
		expect( themeToCssVars( undefined ) ).toEqual( {} )
	} )

	it( 'ignores unknown keys with a debug log', () => {
		const entries: LogEntry[] = []
		const logger = createLogger( () => ( { level: 'debug', handler: ( entry ) => entries.push( entry ) } ) )

		const vars = themeToCssVars( { accent: 'red', accentColour: 'blue', toString: 'x' } as Partial<VideoPlayerTheme>, logger )

		expect( vars ).toEqual( { '--infyn8-accent': 'red' } )
		expect( entries.map( ( entry ) => [entry.level, entry.message] ) ).toEqual( [
			['debug', 'Ignoring unknown theme token "accentColour"'],
			['debug', 'Ignoring unknown theme token "toString"'],
		] )
	} )
} )
