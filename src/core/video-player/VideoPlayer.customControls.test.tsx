import { createRef, type RefObject } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatchMediaEvent, installMediaStubs, setMediaState } from '../../test/media'
import {
	PlaybackRateMenu,
	PlayButton,
	Timeline,
	useVideoPlayerInstance,
	useVideoPlayerState,
	VideoPlayer,
	VideoPlayerButton,
	type VideoPlayerInstance,
	type VideoPlayerProps,
} from '../../video-player'

// The custom button from the docs: built on the public instance, not the store.
function SkipIntroButton () {
	const player = useVideoPlayerInstance()
	return <VideoPlayerButton contentType="text" label="Skip intro" onClick={() => player.seekTo( 30 )} />
}

function CustomBar () {
	const paused = useVideoPlayerState( ( state ) => state.paused )
	return (
		<div data-testid="custom-bar" data-paused={paused}>
			<PlayButton />
			<Timeline />
			<SkipIntroButton />
		</div>
	)
}

const renderPlayer = ( props: Partial<VideoPlayerProps> = {} ) => {
	const ref: RefObject<VideoPlayerInstance | null> = createRef()
	const utils = render(
		<VideoPlayer ref={ref} src="video.mp4" controls={false} {...props}>
			{props.children ?? <CustomBar />}
		</VideoPlayer>,
	)
	const video = ref.current?.video
	const root = utils.container.firstElementChild
	if ( !video || !( root instanceof HTMLElement ) ) throw new Error( 'VideoPlayer did not mount' )
	return { ...utils, video, root }
}

const loadMedia = ( video: HTMLVideoElement, duration = 100 ) => {
	setMediaState( video, { duration, readyState: 1 } )
	act( () => dispatchMediaEvent( video, 'loadedmetadata' ) )
}

describe( 'custom controls (controls={false})', () => {
	let restoreMedia: () => void

	beforeEach( () => {
		restoreMedia = installMediaStubs()
	} )

	afterEach( () => {
		cleanup()
		restoreMedia()
		vi.restoreAllMocks()
	} )

	it( 'renders the custom bar inside the player root instead of the built-in controls', () => {
		const { root } = renderPlayer()

		// The root is what goes fullscreen, so the bar stays visible there.
		expect( root.contains( screen.getByTestId( 'custom-bar' ) ) ).toBe( true )
		expect( root.querySelector( '.infyn8__controls-container' ) ).toBeNull()
		expect( screen.getAllByRole( 'button', { name: 'Play' } ) ).toHaveLength( 1 )
	} )

	it( 'PlayButton plays and pauses the player it is in', async () => {
		const user = userEvent.setup()
		const { video } = renderPlayer()
		loadMedia( video )

		await user.click( screen.getByRole( 'button', { name: 'Play' } ) )
		act( () => dispatchMediaEvent( video, 'play' ) )

		expect( video.paused ).toBe( false )
		expect( screen.getByTestId( 'custom-bar' ) ).toHaveAttribute( 'data-paused', 'false' )
		expect( screen.getByRole( 'button', { name: 'Pause' } ) ).toBeInTheDocument()
	} )

	it( 'a custom button seeks through useVideoPlayerInstance, and the Timeline follows', async () => {
		const user = userEvent.setup()
		const { video } = renderPlayer()
		loadMedia( video )

		await user.click( screen.getByRole( 'button', { name: 'Skip intro' } ) )
		act( () => dispatchMediaEvent( video, 'timeupdate' ) )

		expect( video.currentTime ).toBe( 30 )
		expect( screen.getByRole( 'slider', { name: 'Seek' } ) ).toHaveAttribute( 'aria-valuenow', '30' )
	} )

	it( 'the Timeline seeks on pointer down without the built-in controls', async () => {
		const { video } = renderPlayer()
		loadMedia( video )
		const slider = screen.getByRole( 'slider', { name: 'Seek' } )
		const timeline = slider.parentElement
		if ( !timeline ) throw new Error( 'No timeline root' )
		vi.spyOn( timeline, 'getBoundingClientRect' ).mockReturnValue( { x: 0, left: 0, width: 200 } as DOMRect )

		await act( async () => {
			fireEvent.pointerDown( slider, { buttons: 1, clientX: 50 } )
		} )

		expect( video.currentTime ).toBe( 25 )
	} )

	it( "opens menus inside the player, so they show in fullscreen", async () => {
		const user = userEvent.setup()
		const { root } = renderPlayer( { children: <PlaybackRateMenu /> } )

		await user.click( screen.getByRole( 'button', { name: 'Playback speed' } ) )

		const menu = screen.getByRole( 'dialog', { name: 'Playback speed' } )
		expect( root.contains( menu ) ).toBe( true )
	} )

	it( 'keeps <track> children in the <video> and renders the rest over it', () => {
		const { video } = renderPlayer( {
			children: [
				<track
					key="t"
					kind="subtitles"
					src="en.vtt"
					srcLang="en"
					label="English"
				/>,
				<span key="s" data-testid="badge">LIVE</span>,
			],
		} )

		expect( video.querySelector( 'track' ) ).not.toBeNull()
		expect( video.contains( screen.getByTestId( 'badge' ) ) ).toBe( false )
	} )
} )

describe( 'building blocks outside a player', () => {
	beforeEach( () => {
		// React logs the error it rethrows; keep the test output clean.
		vi.spyOn( console, 'error' ).mockImplementation( () => { } )
	} )

	afterEach( () => {
		cleanup()
		vi.restoreAllMocks()
	} )

	it( 'a control throws an error that says to render it inside <VideoPlayer>', () => {
		expect( () => render( <PlayButton /> ) ).toThrow( /used outside a <VideoPlayer>/ )
	} )

	it( 'a hook names itself in the error', () => {
		expect( () => render( <SkipIntroButton /> ) ).toThrow( /useVideoPlayerInstance was used outside a <VideoPlayer>/ )
	} )
} )
