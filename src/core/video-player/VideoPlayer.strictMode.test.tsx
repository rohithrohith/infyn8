import { createRef, StrictMode, type ReactNode } from 'react'
import { act, cleanup, render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatchMediaEvent, installMediaStubs, setMediaState } from '../../test/media'
import { FakeHls } from '../../test/hls'
import type { TimelineEvent, TrackProps } from '../../types/video-player/player.types'
import { useVideoPlayerStoreInstance } from '../../contexts/VideoPlayerContext'
import { VideoPlayer, type VideoPlayerInstance, type VideoPlayerProps } from '../../video-player'

vi.mock( 'hls.js', async () => ( { default: ( await import( '../../test/hls' ) ).FakeHls } ) )

type PlayerStore = ReturnType<typeof useVideoPlayerStoreInstance>

function StoreProbe ( { onStore }: { onStore: ( store: PlayerStore ) => void } ): ReactNode {
	onStore( useVideoPlayerStoreInstance() )
	return null
}

const tracks = [
	{ src: 'en.vtt', language: 'en', label: 'English' },
	{ src: 'de.vtt', language: 'de', label: 'Deutsch' },
] as TrackProps[]

const timelineData: VideoPlayerProps['timelineData'] = {
	chapters: [{ id: 'intro', title: 'Intro', startTime: 0, endTime: 30 }],
	events: [{ id: 'quiz', title: 'Quiz', startTime: 10, endTime: 10 }] as TimelineEvent[],
}

// StrictMode mounts, unmounts and remounts every effect once; the player must end up exactly as after a single mount.
const renderStrict = ( props: Partial<VideoPlayerProps> = {} ) => {
	const ref = createRef<VideoPlayerInstance>()
	let store: PlayerStore | undefined
	const utils = render(
		<StrictMode>
			<VideoPlayer
				ref={ref}
				src="https://example.com/a.m3u8"
				tracks={tracks}
				timelineData={timelineData}
				keyboard={{ scope: 'global' }}
				panel={<StoreProbe onStore={( s ) => { store = s }} />}
				{...props}
			/>
		</StrictMode>,
	)
	const video = ref.current?.video
	if ( !video || !store ) throw new Error( 'VideoPlayer did not mount' )
	return { ...utils, video, store }
}

const textTracksOfKind = ( video: HTMLVideoElement, kind: TextTrackKind ) =>
	Array.from( video.textTracks ).filter( ( track ) => track.kind === kind )

describe( '<VideoPlayer> in StrictMode', () => {
	let restoreMedia: () => void

	beforeEach( () => {
		restoreMedia = installMediaStubs()
		FakeHls.reset()
	} )

	afterEach( () => {
		cleanup()
		restoreMedia()
	} )

	it( 'binds media listeners and event handler props once', () => {
		const onPlay = vi.fn()
		const { video, store } = renderStrict( { onPlay } )
		const listener = vi.fn()
		store.instance.on( 'play', listener )

		act( () => {
			setMediaState( video, { paused: false } )
			dispatchMediaEvent( video, 'play' )
		} )

		// A doubled media binding fires the event twice; a doubled prop binding calls onPlay twice per event.
		expect( listener ).toHaveBeenCalledOnce()
		expect( onPlay ).toHaveBeenCalledOnce()
	} )

	it( 'creates one hls.js instance and destroys it on unmount', async () => {
		const { unmount } = renderStrict()

		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )
		await new Promise( ( resolve ) => setTimeout( resolve, 20 ) )
		expect( FakeHls.instances ).toHaveLength( 1 )
		expect( FakeHls.instances[0].destroy ).not.toHaveBeenCalled()

		unmount()
		expect( FakeHls.instances[0].destroy ).toHaveBeenCalledOnce()
	} )

	it( 'renders each track once and loads one chapters and one events track', () => {
		const { container, video } = renderStrict()

		act( () => {
			setMediaState( video, { duration: 100, readyState: 1 } )
			dispatchMediaEvent( video, 'loadedmetadata' )
		} )

		expect( container.querySelectorAll( 'track' ) ).toHaveLength( tracks.length )
		expect( textTracksOfKind( video, 'chapters' ) ).toHaveLength( 1 )
		expect( textTracksOfKind( video, 'metadata' ) ).toHaveLength( 1 )
	} )

	it( 'registers one keyboard scope entry, removed on unmount, and a remounted player works', async () => {
		const user = userEvent.setup()
		const { video, store, unmount } = renderStrict()

		await user.keyboard( 'k' )
		expect( video.paused ).toBe( false )

		// A leaked entry would still route page-level keys to this store after unmount.
		const handleKeyDown = vi.fn()
		store.setState( ( state ) => ( { actions: { ...state.actions, handleKeyDown } } ) )
		unmount()
		await user.keyboard( 'k' )
		expect( handleKeyDown ).not.toHaveBeenCalled()

		const remounted = renderStrict()
		await user.keyboard( 'k' )
		expect( remounted.video.paused ).toBe( false )
	} )
} )
