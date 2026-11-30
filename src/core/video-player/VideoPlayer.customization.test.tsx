import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installMediaStubs } from '../../test/media'
import { configurePlayer, type PlayerConfig } from '../playerConfig'
import { createIcons } from '../../constants/icons'
import {
	DEFAULT_COMPONENTS,
	DEFAULT_LAYOUT,
	DEFAULT_STRINGS,
	DEFAULT_VIDEO_PLAYER_CLASSES,
	THEME_CSS_VARS,
	VideoPlayer,
	type VideoPlayerProps,
} from '../../video-player'

type Source = 'config' | 'prop'
type Option = 'theme' | 'classes' | 'icons' | 'strings' | 'layout' | 'components'

interface Case {
	option: Option
	config: PlayerConfig
	prop: Partial<VideoPlayerProps>
	/** Asserts which layer the rendered player shows. */
	expectFrom: ( container: HTMLElement, source: Source ) => void
	/** Clears the configured value again; components can't be cleared, so their marker leaks harmlessly. */
	reset?: PlayerConfig
}

const rootOf = ( container: HTMLElement ) => container.querySelector<HTMLElement>( '.infyn8' )

const leftLabels = ( container: HTMLElement ) => {
	const group = container.querySelector<HTMLElement>( '.infyn8__controls--left' )
	return group ? within( group ).queryAllByRole( 'button' ).map( ( button ) => button.getAttribute( 'aria-label' ) ) : null
}

// Every customization option resolves default ← configurePlayer() ← prop. Classes add rather than
// replace, so for them the prop "wins" by coming after the configured class.
const cases: Case[] = [
	{
		option: 'theme',
		config: { theme: { accent: 'red' } },
		prop: { theme: { accent: 'blue' } },
		expectFrom: ( container, source ) => {
			expect( rootOf( container )?.style.getPropertyValue( '--infyn8-accent' ) ).toBe( source === 'prop' ? 'blue' : 'red' )
		},
		reset: { theme: { accent: undefined } },
	},
	{
		option: 'classes',
		config: { classes: { root: 'cfg-root' } },
		prop: { classes: { root: 'prop-root' } },
		expectFrom: ( container, source ) => {
			expect( rootOf( container )?.className ).toMatch( source === 'prop' ? /prop-root$/ : /cfg-root$/ )
		},
		reset: { classes: { root: undefined } },
	},
	{
		option: 'icons',
		config: { icons: { enterFullscreen: <i data-testid="cfg-icon" /> } },
		prop: { icons: { enterFullscreen: <i data-testid="prop-icon" /> } },
		expectFrom: ( _, source ) => {
			const button = screen.getByRole( 'button', { name: 'Enter fullscreen' } )
			expect( within( button ).getByTestId( `${source === 'prop' ? 'prop' : 'cfg'}-icon` ) ).toBeInTheDocument()
		},
		reset: { icons: { enterFullscreen: undefined } },
	},
	{
		option: 'strings',
		config: { strings: { enterFullscreen: 'From config' } },
		prop: { strings: { enterFullscreen: 'From prop' } },
		expectFrom: ( _, source ) => {
			expect( screen.getByRole( 'button', { name: source === 'prop' ? 'From prop' : 'From config' } ) ).toBeInTheDocument()
		},
		reset: { strings: { enterFullscreen: undefined } },
	},
	{
		option: 'layout',
		config: { layout: { controlsBar: { left: ['play'] } } },
		prop: { layout: { controlsBar: { left: ['volume'] } } },
		expectFrom: ( container, source ) => {
			expect( leftLabels( container ) ).toEqual( source === 'prop' ? ['Mute'] : ['Play'] )
		},
		// A full layer drops everything configured before it.
		reset: { layout: DEFAULT_LAYOUT },
	},
	{
		option: 'components',
		config: { components: { Spinner: () => <div data-testid="cfg-spinner" /> } },
		prop: { components: { Spinner: () => <div data-testid="prop-spinner" /> } },
		expectFrom: ( _, source ) => {
			expect( screen.getByTestId( `${source === 'prop' ? 'prop' : 'cfg'}-spinner` ) ).toBeInTheDocument()
			expect( screen.queryByTestId( `${source === 'prop' ? 'cfg' : 'prop'}-spinner` ) ).toBeNull()
		},
	},
]

describe( 'VideoPlayer customization layering', () => {
	let restoreMedia: () => void

	beforeEach( () => {
		restoreMedia = installMediaStubs()
		// Wide, so the narrow layout overrides don't apply.
		vi.spyOn( HTMLElement.prototype, 'getBoundingClientRect' ).mockReturnValue( { width: 1000, left: 0 } as DOMRect )
	} )

	afterEach( () => {
		cleanup()
		vi.restoreAllMocks()
		restoreMedia()
	} )

	// `on*` names are reserved for events.
	it( 'has no option key starting with "on", at any depth', () => {
		const keysOf = ( value: unknown, path: string ): string[] => {
			if ( !value || typeof value !== 'object' || Array.isArray( value ) ) return []
			return Object.entries( value ).flatMap( ( [key, child] ) => [`${path}.${key}`, ...keysOf( child, `${path}.${key}` )] )
		}
		const keys = [
			...keysOf( THEME_CSS_VARS, 'theme' ),
			...keysOf( DEFAULT_VIDEO_PLAYER_CLASSES, 'classes' ),
			...keysOf( createIcons( '' ), 'icons' ).filter( ( key ) => key.split( '.' ).length === 2 ),
			...keysOf( DEFAULT_STRINGS, 'strings' ),
			...keysOf( DEFAULT_LAYOUT, 'layout' ),
			...keysOf( DEFAULT_COMPONENTS, 'components' ),
		]

		expect( keys.length ).toBeGreaterThan( 100 )
		expect( keys.filter( ( key ) => /\.on[^.]*$/.test( key ) ) ).toEqual( [] )
	} )

	describe.each( cases )( '$option', ( { config, prop, expectFrom, reset } ) => {
		afterEach( () => {
			if ( reset ) configurePlayer( reset )
		} )

		it( 'works as a prop', () => {
			const { container } = render( <VideoPlayer src="video.mp4" {...prop} /> )
			expectFrom( container, 'prop' )
		} )

		it( 'works through configurePlayer()', () => {
			configurePlayer( config )
			const { container } = render( <VideoPlayer src="video.mp4" /> )
			expectFrom( container, 'config' )
		} )

		it( 'the prop wins over configurePlayer()', () => {
			configurePlayer( config )
			const { container } = render( <VideoPlayer src="video.mp4" {...prop} /> )
			expectFrom( container, 'prop' )
		} )
	} )
} )
