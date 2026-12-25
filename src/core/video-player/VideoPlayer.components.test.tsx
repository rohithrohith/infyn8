import { createRef } from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatchMediaEvent, installMediaStubs, setMediaState } from '../../test/media'
import { configurePlayer } from '../playerConfig'
import {
	DEFAULT_COMPONENTS,
	VideoPlayer,
	type CenterPlayButtonProps,
	type ErrorOverlayProps,
	type SeekFlashProps,
	type ShortcutsOverlayProps,
	type StartOverlayProps,
	type TooltipProps,
	type VideoPlayerInstance,
	type VideoPlayerProps,
} from '../../video-player'

const renderPlayer = ( props: Partial<VideoPlayerProps> = {} ) => {
	const ref = createRef<VideoPlayerInstance>()
	const element = ( next: Partial<VideoPlayerProps> ) => <VideoPlayer ref={ref} src="video.mp4" {...next} />
	const utils = render( element( props ) )
	const video = ref.current?.video
	if ( !video ) throw new Error( 'VideoPlayer has no <video> yet' )
	const root = utils.container.firstElementChild as HTMLElement

	return { ...utils, video, root, rerenderWith: ( next: Partial<VideoPlayerProps> ) => utils.rerender( element( next ) ) }
}

const fire = ( video: HTMLVideoElement, type: string ) => act( () => dispatchMediaEvent( video, type ) )

const loadMedia = ( video: HTMLVideoElement, duration = 100 ) => {
	setMediaState( video, { duration, readyState: 1 } )
	fire( video, 'loadedmetadata' )
}

const mediaError = ( video: HTMLVideoElement ) => {
	Object.defineProperty( video, 'error', { configurable: true, value: { code: 2, message: 'Network failed' } } )
	fire( video, 'error' )
}

describe( '<VideoPlayer components>', () => {
	let restoreMedia: () => void

	beforeEach( () => {
		restoreMedia = installMediaStubs()
		// Media errors are logged.
		vi.spyOn( console, 'error' ).mockImplementation( () => { } )
	} )

	afterEach( () => {
		cleanup()
		restoreMedia()
		vi.restoreAllMocks()
	} )

	describe( 'Spinner', () => {
		it( 'renders in place of the built-in one while buffering', () => {
			const { video, container } = renderPlayer( { components: { Spinner: () => <div data-testid="my-spinner" /> } } )

			expect( screen.getByTestId( 'my-spinner' ) ).toBeInTheDocument()
			expect( container.querySelector( '.infyn8__buffering' ) ).toBeNull()

			fire( video, 'playing' )
			expect( screen.queryByTestId( 'my-spinner' ) ).toBeNull()
		} )

		it( 'can wrap the default', () => {
			const { container } = renderPlayer( {
				components: { Spinner: () => <div data-testid="wrapper"><DEFAULT_COMPONENTS.Spinner /></div> },
			} )

			expect( screen.getByTestId( 'wrapper' ) ).toContainElement( container.querySelector<HTMLElement>( '.infyn8__buffering' ) )
		} )

		it( 'hides behind the error overlay after a media error', () => {
			const { video } = renderPlayer( { components: { Spinner: () => <div data-testid="my-spinner" /> } } )

			mediaError( video )

			expect( screen.getByRole( 'alert' ) ).toBeInTheDocument()
			expect( screen.queryByTestId( 'my-spinner' ) ).toBeNull()
		} )
	} )

	describe( 'ErrorOverlay', () => {
		function MyErrorOverlay ( { error, retry }: ErrorOverlayProps ) {
			return <div role="alert">{`${error.code}: ${error.message}`}<button onClick={retry}>Try again</button></div>
		}

		it( 'the default shows after a media error, with a Retry button', () => {
			const { video } = renderPlayer()
			expect( screen.queryByRole( 'alert' ) ).toBeNull()

			mediaError( video )

			expect( screen.getByRole( 'alert' ) ).toHaveTextContent( 'This video could not be played.' )
			expect( screen.getByRole( 'button', { name: 'Retry' } ) ).toBeInTheDocument()
		} )

		it( 'a custom one receives the error', () => {
			const { video } = renderPlayer( { components: { ErrorOverlay: MyErrorOverlay } } )

			mediaError( video )

			expect( screen.getByRole( 'alert' ) ).toHaveTextContent( '2: Network failed' )
		} )

		it( 'retry from a custom one reloads the source and resumes where playback stopped', async () => {
			const user = userEvent.setup()
			const { video } = renderPlayer( { components: { ErrorOverlay: MyErrorOverlay } } )
			loadMedia( video )
			setMediaState( video, { currentTime: 42 } )
			fire( video, 'timeupdate' )
			mediaError( video )
			const setSrc = vi.spyOn( HTMLMediaElement.prototype, 'src', 'set' )

			await user.click( screen.getByRole( 'button', { name: 'Try again' } ) )

			expect( setSrc ).toHaveBeenCalledWith( 'video.mp4' )
			// What the browser fires as the reloaded source replaces the failed one.
			fire( video, 'emptied' )
			expect( screen.queryByRole( 'alert' ) ).toBeNull()
			setMediaState( video, { currentTime: 0 } )
			loadMedia( video )
			expect( video.currentTime ).toBe( 42 )
		} )
	} )

	describe( 'StartOverlay', () => {
		function MyStartOverlay ( { poster, play }: StartOverlayProps ) {
			return <button onClick={play}>{`Start ${poster}`}</button>
		}

		it( 'receives the poster, starts playback, and stays hidden once the source has played', async () => {
			const user = userEvent.setup()
			const { video } = renderPlayer( { poster: 'poster.jpg', components: { StartOverlay: MyStartOverlay } } )

			await user.click( screen.getByRole( 'button', { name: 'Start poster.jpg' } ) )
			expect( video.paused ).toBe( false )

			fire( video, 'play' )
			expect( screen.queryByRole( 'button', { name: /^Start/ } ) ).toBeNull()

			fire( video, 'pause' )
			expect( screen.queryByRole( 'button', { name: /^Start/ } ) ).toBeNull()
		} )

		it( 'shows again for a new source', () => {
			const components = { StartOverlay: MyStartOverlay }
			const { video, rerenderWith } = renderPlayer( { components } )
			fire( video, 'play' )

			rerenderWith( { src: 'other.mp4', components } )
			fire( video, 'emptied' )

			expect( screen.getByRole( 'button', { name: /^Start/ } ) ).toBeInTheDocument()
		} )
	} )

	describe( 'CenterPlayButton', () => {
		it( 'on touch devices, receives the playing state, and its click toggles playback once', async () => {
			vi.spyOn( window, 'matchMedia' ).mockImplementation( ( query ) => Object.assign( new EventTarget(), {
				matches: true, media: query, onchange: null, addListener: () => {}, removeListener: () => {},
			} ) as unknown as MediaQueryList )
			const user = userEvent.setup()
			const CenterPlayButton = ( { playing, togglePlay }: CenterPlayButtonProps ) => (
				<button onClick={togglePlay}>{playing ? 'Big pause' : 'Big play'}</button>
			)
			const { video } = renderPlayer( { components: { CenterPlayButton } } )
			fire( video, 'playing' )

			await user.click( screen.getByRole( 'button', { name: 'Big play' } ) )

			expect( video.paused ).toBe( false )
			fire( video, 'play' )
			expect( screen.getByRole( 'button', { name: 'Big pause' } ) ).toBeInTheDocument()
		} )
	} )

	describe( 'SeekFlash', () => {
		it( 'receives the side and seconds of a keyboard seek', async () => {
			const user = userEvent.setup()
			const SeekFlash = ( { side, amount }: SeekFlashProps ) => <div data-testid="flash">{`${side} ${amount}`}</div>
			const { video, root } = renderPlayer( { components: { SeekFlash } } )
			loadMedia( video )
			act( () => root.focus() )

			await user.keyboard( '{ArrowRight}' )

			expect( video.currentTime ).toBeGreaterThan( 0 )
			expect( screen.getByTestId( 'flash' ) ).toHaveTextContent( `right ${video.currentTime}` )
		} )
	} )

	describe( 'ShortcutsOverlay', () => {
		function MyShortcuts ( { groups, close }: ShortcutsOverlayProps ) {
			return (
				<div role="dialog" aria-label="My shortcuts">
					{groups.map( ( group ) => <h3 key={group.title}>{group.title}</h3> )}
					<button onClick={close}>Done</button>
				</div>
			)
		}

		it( 'opens on ? with the grouped shortcuts, and close() closes it', async () => {
			const user = userEvent.setup()
			const { root } = renderPlayer( { components: { ShortcutsOverlay: MyShortcuts } } )
			act( () => root.focus() )

			await user.keyboard( '?' )

			expect( screen.getByRole( 'dialog', { name: 'My shortcuts' } ) ).toHaveTextContent( 'Playback' )
			await user.click( screen.getByRole( 'button', { name: 'Done' } ) )
			expect( screen.queryByRole( 'dialog' ) ).toBeNull()
		} )

		it( 'Escape closes it and focus returns to where it was', async () => {
			const user = userEvent.setup()
			const { root } = renderPlayer( { components: { ShortcutsOverlay: MyShortcuts } } )
			act( () => root.focus() )
			await user.keyboard( '?' )
			act( () => screen.getByRole( 'button', { name: 'Done' } ).focus() )

			await user.keyboard( '{Escape}' )

			expect( screen.queryByRole( 'dialog' ) ).toBeNull()
			expect( document.activeElement ).toBe( root )
		} )
	} )

	describe( 'Tooltip', () => {
		it( "receives a button's label and shortcut, and wraps the working button", async () => {
			const user = userEvent.setup()
			const Tooltip = ( { label, shortcut, placement, children }: TooltipProps ) => (
				<span data-testid="tip" data-label={String( label )} data-shortcut={shortcut ?? 'none'} data-placement={placement}>{children}</span>
			)
			const { video } = renderPlayer( { components: { Tooltip } } )

			const play = screen.getByRole( 'button', { name: 'Play' } )
			expect( play.closest( '[data-testid=tip]' ) ).toMatchObject( { dataset: { label: 'Play', shortcut: 'Space', placement: 'top' } } )
			expect( screen.getByRole( 'button', { name: 'Settings' } ).closest( '[data-testid=tip]' ) ).toHaveAttribute( 'data-shortcut', 'none' )

			await user.click( play )
			expect( video.paused ).toBe( false )
		} )
	} )

	describe( 'layering', () => {
		afterEach( () => {
			configurePlayer( { components: { Spinner: undefined, ErrorOverlay: undefined } } )
		} )

		it( 'the prop wins over configurePlayer() per component, and a removed prop falls back', () => {
			configurePlayer( { components: { Spinner: () => <i data-testid="cfg-spinner" />, ErrorOverlay: () => <i data-testid="cfg-error" /> } } )
			const { video, rerenderWith } = renderPlayer( { components: { Spinner: () => <i data-testid="prop-spinner" /> } } )

			expect( screen.getByTestId( 'prop-spinner' ) ).toBeInTheDocument()

			rerenderWith( {} )
			expect( screen.getByTestId( 'cfg-spinner' ) ).toBeInTheDocument()

			mediaError( video )
			expect( screen.getByTestId( 'cfg-error' ) ).toBeInTheDocument()
		} )
	} )
} )
