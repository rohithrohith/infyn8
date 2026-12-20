import { createRef, StrictMode, type ReactNode } from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatchMediaEvent, installMediaStubs } from '../../test/media'
import { FakeHls, manifestLevels } from '../../test/hls'
import { useVideoPlayerStoreInstance } from '../../contexts/VideoPlayerContext'
import { VideoPlayer, type VideoPlayerInstance, type VideoPlayerProps } from '../../video-player'

vi.mock( 'hls.js', async () => ( { default: ( await import( '../../test/hls' ) ).FakeHls } ) )

type PlayerStore = ReturnType<typeof useVideoPlayerStoreInstance>

function StoreProbe ( { onStore }: { onStore: ( store: PlayerStore ) => void } ): ReactNode {
	onStore( useVideoPlayerStoreInstance() )
	return null
}

const renderPlayer = ( src: string, props: Partial<VideoPlayerProps> = {} ) => {
	const ref = createRef<VideoPlayerInstance>()
	let store: PlayerStore | undefined
	const element = ( next: Partial<VideoPlayerProps> ) => (
		<StrictMode>
			<VideoPlayer ref={ref} src={src} panel={<StoreProbe onStore={( s ) => { store = s }} />} {...next} />
		</StrictMode>
	)
	const utils = render( element( props ) )

	return {
		...utils,
		ref,
		state: () => {
			if ( !store ) throw new Error( 'Store probe did not render' )
			return store.getState()
		},
		rerenderWith: ( next: Partial<VideoPlayerProps> ) => utils.rerender( element( next ) ),
	}
}

describe( '<VideoPlayer> HLS', () => {
	let restoreMedia: () => void

	beforeEach( () => {
		restoreMedia = installMediaStubs()
		FakeHls.reset()
	} )

	afterEach( () => {
		cleanup()
		restoreMedia()
	} )

	it( 'creates a single hls.js instance per source, even under StrictMode', async () => {
		renderPlayer( 'https://example.com/a.m3u8' )

		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )
		await new Promise( ( resolve ) => setTimeout( resolve, 20 ) )

		expect( FakeHls.instances ).toHaveLength( 1 )
		expect( FakeHls.instances[0].destroy ).not.toHaveBeenCalled()
	} )

	it( 'destroys the instance and resets quality on source change and unmount', async () => {
		const { state, rerenderWith, unmount, ref } = renderPlayer( 'https://example.com/a.m3u8' )
		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )
		const [first] = FakeHls.instances
		const events: unknown[] = []
		ref.current?.on( 'quality:levels', ( event ) => events.push( event.detail.levels.length ) )
		ref.current?.on( 'quality:change', ( event ) => events.push( event.detail.level ) )

		act( () => {
			first.emit( FakeHls.Events.MANIFEST_PARSED, { levels: manifestLevels } )
			first.emit( FakeHls.Events.LEVEL_SWITCHED, { level: 1 } )
		} )
		expect( state().qualityLevels ).toHaveLength( 2 )
		expect( state().activeQuality ).toBe( 1 )
		expect( events ).toEqual( [2, 'auto'] )

		rerenderWith( { src: 'https://example.com/b.m3u8' } )

		expect( first.destroy ).toHaveBeenCalledOnce()
		expect( state().qualityLevels ).toEqual( [] )
		expect( state().activeQuality ).toBe( -1 )
		expect( state().currentQuality ).toBe( -1 )

		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 2 ) )
		const second = FakeHls.instances[1]
		expect( second.loadSource ).toHaveBeenCalledWith( 'https://example.com/b.m3u8' )

		unmount()

		expect( second.destroy ).toHaveBeenCalledOnce()
	} )

	it( 'the type prop sends a URL without `.m3u8` through hls.js, and is not set on the <video>', async () => {
		const { container } = renderPlayer( 'https://lorem.video/hls/bunny/', { type: 'application/vnd.apple.mpegurl' } )

		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )

		expect( FakeHls.instances[0].loadSource ).toHaveBeenCalledWith( 'https://lorem.video/hls/bunny/' )
		expect( container.querySelector( 'video' ) ).not.toHaveAttribute( 'type' )
	} )

	it( 'shows the error overlay when hls.js gives up, and Retry loads the source again', async () => {
		const user = userEvent.setup()
		const { container, ref, state } = renderPlayer( 'https://example.com/missing.m3u8' )
		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )
		const [first] = FakeHls.instances

		act( () => first.emit( FakeHls.Events.ERROR, {
			fatal: true,
			type: FakeHls.ErrorTypes.NETWORK_ERROR,
			details: 'manifestLoadError',
			error: new Error( 'HTTP 404' ),
		} ) )

		expect( screen.getByRole( 'alert' ) ).toBeInTheDocument()
		expect( ref.current?.state.error ).toEqual( { code: 'manifestLoadError', message: 'HTTP 404' } )
		expect( state().loadingStatus ).toBe( false )
		// Destroying would reload the <video>, and its 'emptied' clears the error.
		expect( first.destroy ).not.toHaveBeenCalled()

		await user.click( screen.getByRole( 'button', { name: 'Retry' } ) )

		expect( first.destroy ).toHaveBeenCalledOnce()
		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 2 ) )
		expect( FakeHls.instances[1].loadSource ).toHaveBeenCalledWith( 'https://example.com/missing.m3u8' )
		// What the browser fires as hls.js attaches to the <video> again.
		const video = container.querySelector( 'video' )
		if ( !video ) throw new Error( 'No <video>' )
		act( () => dispatchMediaEvent( video, 'emptied' ) )
		expect( screen.queryByRole( 'alert' ) ).toBeNull()
	} )

	it( 'setQuality locks a level or returns to auto, and state tracks the playing level', async () => {
		const { ref } = renderPlayer( 'https://example.com/a.m3u8' )
		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )
		const [hls] = FakeHls.instances
		const player = ref.current
		if ( !player ) throw new Error( 'VideoPlayer ref is not attached' )

		act( () => {
			hls.emit( FakeHls.Events.MANIFEST_PARSED, { levels: manifestLevels } )
			hls.emit( FakeHls.Events.LEVEL_SWITCHED, { level: 0 } )
		} )
		expect( player.state ).toMatchObject( { quality: 'auto', activeQuality: 0 } )

		act( () => player.setQuality( 1 ) )
		expect( hls.currentLevel ).toBe( 1 )
		expect( player.state.quality ).toBe( 1 )

		act( () => player.setQuality( 'auto' ) )
		expect( hls.currentLevel ).toBe( -1 )
		expect( player.state.quality ).toBe( 'auto' )
	} )
} )
