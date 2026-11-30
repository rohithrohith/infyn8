import { createRef } from 'react'
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatchMediaEvent, installMediaStubs, setMediaState } from '../test/media'
import type { TimelineChapter } from '../types/video-player/player.types'
import { VideoPlayer, type VideoPlayerInstance, type VideoPlayerProps } from '.'

const renderPlayer = ( props: Partial<VideoPlayerProps> = {} ) => {
	const ref = createRef<VideoPlayerInstance>()
	render( <VideoPlayer ref={ref} src="video.mp4" {...props} /> )
	const player = ref.current
	if ( !player?.video ) throw new Error( 'VideoPlayer ref is not attached' )
	return { player, video: player.video }
}

const fire = ( video: HTMLVideoElement, type: string ) => act( () => dispatchMediaEvent( video, type ) )

const loadMedia = ( video: HTMLVideoElement, duration = 100 ) => {
	setMediaState( video, { duration, readyState: 1 } )
	fire( video, 'loadedmetadata' )
}

const timeUpdate = ( video: HTMLVideoElement, time: number ) => {
	setMediaState( video, { currentTime: time } )
	fire( video, 'timeupdate' )
}

describe( 'VideoPlayerInstance', () => {
	let restoreMedia: () => void

	beforeEach( () => {
		restoreMedia = installMediaStubs()
	} )

	afterEach( () => {
		cleanup()
		restoreMedia()
	} )

	describe( 'subscribe', () => {
		it( 'calls the listener only when the selected value changes, with the previous value', () => {
			const { player, video } = renderPlayer()
			const listener = vi.fn()
			player.subscribe( ( s ) => s.paused, listener )

			timeUpdate( video, 3 )
			timeUpdate( video, 4 )
			expect( listener ).not.toHaveBeenCalled()

			fire( video, 'play' )
			expect( listener ).toHaveBeenCalledExactlyOnceWith( false, true )
		} )

		it( 'uses isEqual for selectors that build new objects', () => {
			const { player, video } = renderPlayer()
			const listener = vi.fn()
			player.subscribe( ( s ) => ( { paused: s.paused } ), listener, ( a, b ) => a.paused === b.paused )

			timeUpdate( video, 3 )
			expect( listener ).not.toHaveBeenCalled()
		} )

		it( 'stops after unsubscribe', () => {
			const { player, video } = renderPlayer()
			const listener = vi.fn()
			const unsubscribe = player.subscribe( ( s ) => s.currentTime, listener )

			timeUpdate( video, 3 )
			unsubscribe()
			timeUpdate( video, 4 )

			expect( listener ).toHaveBeenCalledOnce()
		} )
	} )

	it( 'ready is true after the first canplay with metadata, and false again on a new source', () => {
		const { player, video } = renderPlayer()
		fire( video, 'canplay' )
		expect( player.state.ready ).toBe( false )

		loadMedia( video )
		fire( video, 'canplay' )
		expect( player.state.ready ).toBe( true )

		fire( video, 'emptied' )
		expect( player.state.ready ).toBe( false )
	} )

	describe( 'mute / unmute', () => {
		it( 'mute keeps the volume; calling it twice stays muted', () => {
			const { player } = renderPlayer()
			act( () => player.setVolume( 0.6 ) )

			act( () => player.mute() )
			act( () => player.mute() )

			expect( player.state ).toMatchObject( { muted: true, volume: 0.6 } )
		} )

		it( 'unmute at volume 0 brings back the last audible volume', () => {
			const { player } = renderPlayer()
			act( () => player.setVolume( 0.4 ) )
			act( () => player.setVolume( 0 ) )

			act( () => player.unmute() )

			expect( player.state ).toMatchObject( { muted: false, volume: 0.4 } )
		} )
	} )

	describe( 'selectCaptions', () => {
		const renderWithCaptions = () => {
			const rendered = renderPlayer()
			act( () => {
				rendered.video.addTextTrack( 'captions', 'English', 'en' )
				rendered.video.addTextTrack( 'captions', 'French', 'fr' )
			} )
			return rendered
		}

		it( 'shows the track with that id and turns captions off for null', () => {
			const { player } = renderWithCaptions()
			const french = player.state.captions.tracks.find( ( t ) => t.language === 'fr' )
			if ( !french ) throw new Error( 'No French track' )

			act( () => player.selectCaptions( french.id ) )
			expect( player.state.captions ).toMatchObject( { enabled: true, activeTrack: { id: french.id, language: 'fr' } } )

			act( () => player.selectCaptions( null ) )
			expect( player.state.captions ).toMatchObject( { enabled: false, activeTrack: null } )
		} )

		it( 'ignores an id that is not a captions track', () => {
			const { player } = renderWithCaptions()
			const before = player.state.captions

			act( () => player.selectCaptions( 99 ) )

			expect( player.state.captions ).toBe( before )
		} )
	} )

	describe( 'nextChapter / prevChapter', () => {
		const chapters: TimelineChapter[] = [
			{ id: 'a', title: 'A', startTime: 0, endTime: 30 },
			{ id: 'b', title: 'B', startTime: 30, endTime: 60, playable: false },
			{ id: 'c', title: 'C', startTime: 60, endTime: 100 },
		]

		it( 'move between playable chapter starts and fire before:seek with source api', () => {
			const { player, video } = renderPlayer( { timelineData: { chapters } } )
			loadMedia( video )
			const sources: string[] = []
			player.on( 'before:seek', ( e ) => { sources.push( e.detail.source ) } )
			timeUpdate( video, 10 )

			act( () => player.nextChapter() )
			expect( video.currentTime ).toBe( 60 )

			timeUpdate( video, 70 )
			act( () => player.prevChapter() )
			expect( video.currentTime ).toBe( 60 )

			expect( sources ).toEqual( ['api', 'api'] )
		} )
	} )
} )
