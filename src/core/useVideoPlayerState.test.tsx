import { createRef, type ReactNode } from 'react'
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { dispatchMediaEvent, installMediaStubs, setMediaState } from '../test/media'
import { useVideoPlayerState, VideoPlayer, type VideoPlayerInstance, type VideoPlayerState } from '../video-player'

// Renders nothing; reports every value the hook hands back, one entry per render.
function StateProbe<T> ( { selector, isEqual, seen }: {
	selector: ( state: VideoPlayerState ) => T
	isEqual?: ( a: T, b: T ) => boolean
	seen: T[]
} ): ReactNode {
	seen.push( useVideoPlayerState( selector, isEqual ) )
	return null
}

const renderWithProbe = <T,>( selector: ( state: VideoPlayerState ) => T, isEqual?: ( a: T, b: T ) => boolean ) => {
	const ref = createRef<VideoPlayerInstance>()
	const seen: T[] = []
	render( <VideoPlayer ref={ref} src="video.mp4" panel={<StateProbe selector={selector} isEqual={isEqual} seen={seen} />} /> )
	const player = ref.current
	if ( !player?.video ) throw new Error( 'VideoPlayer ref is not attached' )
	return { player, video: player.video, seen }
}

const fire = ( video: HTMLVideoElement, type: string ) => act( () => dispatchMediaEvent( video, type ) )

describe( 'useVideoPlayerState', () => {
	let restoreMedia: () => void

	beforeEach( () => {
		restoreMedia = installMediaStubs()
	} )

	afterEach( () => {
		cleanup()
		restoreMedia()
	} )

	it( 'updates on media events', () => {
		const { video, seen } = renderWithProbe( ( s ) => s )

		setMediaState( video, { duration: 100, readyState: 1 } )
		fire( video, 'loadedmetadata' )
		setMediaState( video, { currentTime: 12 } )
		fire( video, 'timeupdate' )
		fire( video, 'play' )
		fire( video, 'waiting' )

		expect( seen.at( -1 ) ).toMatchObject( { duration: 100, currentTime: 12, playing: true, paused: false, buffering: true } )

		fire( video, 'pause' )
		fire( video, 'ended' )

		expect( seen.at( -1 ) ).toMatchObject( { playing: false, paused: true, ended: true } )
	} )

	it( 're-renders only when the selected value changes', () => {
		const { video, seen } = renderWithProbe( ( s ) => s.paused )
		const renders = seen.length

		setMediaState( video, { currentTime: 3 } )
		fire( video, 'timeupdate' )
		setMediaState( video, { currentTime: 4 } )
		fire( video, 'timeupdate' )
		expect( seen.length ).toBe( renders )

		fire( video, 'play' )
		expect( seen.length ).toBe( renders + 1 )
		expect( seen.at( -1 ) ).toBe( false )
	} )

	it( 'uses isEqual for selectors that build new objects', () => {
		const sameVolume = ( a: { volume: number, muted: boolean }, b: { volume: number, muted: boolean } ) =>
			a.volume === b.volume && a.muted === b.muted
		const { video, seen } = renderWithProbe( ( s ) => ( { volume: s.volume, muted: s.muted } ), sameVolume )
		const renders = seen.length

		setMediaState( video, { currentTime: 3 } )
		fire( video, 'timeupdate' )
		expect( seen.length ).toBe( renders )

		act( () => {
			video.muted = true
			dispatchMediaEvent( video, 'volumechange' )
		} )
		expect( seen.length ).toBe( renders + 1 )
		expect( seen.at( -1 ) ).toEqual( { volume: 1, muted: true } )
	} )

	it( 'returns the same object as instance.state', () => {
		const { player, video, seen } = renderWithProbe( ( s ) => s )

		setMediaState( video, { currentTime: 8 } )
		fire( video, 'timeupdate' )

		expect( seen.at( -1 ) ).toBe( player.state )
		expect( player.state.currentTime ).toBe( 8 )
	} )
} )
