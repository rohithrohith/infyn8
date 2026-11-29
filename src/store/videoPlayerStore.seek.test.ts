import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { dispatchMediaEvent, installMediaStubs, setMediaState } from '../test/media'
import type { VideoPlayerEvent } from '../video-player/events'
import type { TimelineChapter } from '../types/video-player/player.types'
import { createVideoPlayerStore } from './videoPlayerStore'

type BeforeSeek = VideoPlayerEvent<'before:seek'>

// 0-20 playable, 20-40 unplayable, 40-100 playable.
const CHAPTERS: TimelineChapter[] = [
	{ id: 'intro', title: 'Intro', startTime: 0, endTime: 20 },
	{ id: 'locked', title: 'Locked', startTime: 20, endTime: 40, playable: false },
	{ id: 'rest', title: 'Rest', startTime: 40, endTime: 100 },
]

describe( 'video player seek actions', () => {
	let restoreMedia: () => void
	let store: ReturnType<typeof createVideoPlayerStore>
	let video: HTMLVideoElement
	let beforeSeek: BeforeSeek[]

	const actions = () => store.getState().actions
	const preventSeeks = () => store.emitter.on( 'before:seek', ( e ) => e.preventDefault() )

	beforeEach( () => {
		restoreMedia = installMediaStubs()
		video = document.createElement( 'video' )
		setMediaState( video, { duration: 100, currentTime: 10, readyState: 4 } )
		dispatchMediaEvent( video, 'loadedmetadata' )

		store = createVideoPlayerStore()
		store.setState( { videoElement: video, duration: 100, seekStep: 10, options: {}, maxTimeWatched: 0, timelineChapters: [] } )

		beforeSeek = []
		store.emitter.on( 'before:seek', ( e ) => beforeSeek.push( e ) )
	} )

	afterEach( () => {
		store.emitter.clear()
		restoreMedia()
	} )

	describe( 'seekTo', () => {
		it( 'fires before:seek with matching to and requestedTo when nothing redirects', () => {
			actions().seekTo( 50 )

			expect( beforeSeek.map( ( e ) => e.detail ) ).toEqual( [{ from: 10, to: 50, requestedTo: 50, source: 'api' }] )
			expect( video.currentTime ).toBe( 50 )
			expect( store.getState().currentTime ).toBe( 50 )
		} )

		it( 'reports the clamped time as requestedTo', () => {
			actions().seekTo( 150 )

			expect( beforeSeek[0].detail ).toMatchObject( { requestedTo: 100, to: 100 } )
		} )

		it( 'reports the resolved time as to and the request as requestedTo', () => {
			store.setState( { timelineChapters: CHAPTERS } )

			actions().seekTo( 30, 'keyboard' )

			expect( beforeSeek[0].detail ).toEqual( { from: 10, to: 15, requestedTo: 30, source: 'keyboard' } )
			expect( video.currentTime ).toBe( 15 )
		} )

		it( 'does not seek when before:seek is prevented', () => {
			preventSeeks()

			actions().seekTo( 50 )

			expect( video.currentTime ).toBe( 10 )
			expect( store.getState().currentTime ).toBe( 0 )
		} )

		it( "is what the instance calls, with source 'api'", () => {
			store.instance.seekTo( 40 )

			expect( beforeSeek[0].detail ).toMatchObject( { to: 40, source: 'api' } )
			expect( beforeSeek[0].player ).toBe( store.instance )
		} )
	} )

	describe( 'seekPlusTen / seekMinusTen', () => {
		it( 'fire before:seek with the step applied', () => {
			actions().seekPlusTen( 1, 'keyboard' )
			actions().seekMinusTen( 2, 'button' )

			expect( beforeSeek.map( ( e ) => e.detail ) ).toEqual( [
				{ from: 10, to: 20, requestedTo: 20, source: 'keyboard' },
				{ from: 20, to: 0, requestedTo: 0, source: 'button' },
			] )
		} )

		it( 'report the resolved time as to and the request as requestedTo', () => {
			store.setState( { timelineChapters: CHAPTERS } )
			video.currentTime = 15

			const moved = actions().seekPlusTen( 1, 'keyboard' )

			expect( beforeSeek[0].detail ).toEqual( { from: 15, to: 15, requestedTo: 25, source: 'keyboard' } )
			expect( moved ).toBe( 0 )
		} )

		it( 'do not seek and return 0 when before:seek is prevented', () => {
			preventSeeks()

			expect( actions().seekPlusTen() ).toBe( 0 )
			expect( actions().seekMinusTen() ).toBe( 0 )
			expect( video.currentTime ).toBe( 10 )
		} )

		it( 'ignore the forward restriction, which is for the timeline only', () => {
			store.setState( { options: { seekingforward: false }, maxTimeWatched: 10 } )

			actions().seekPlusTen( 1, 'keyboard' )

			expect( beforeSeek[0].detail ).toMatchObject( { to: 20, requestedTo: 20 } )
			expect( video.currentTime ).toBe( 20 )
		} )
	} )

	describe( 'seekPlayback (timeline scrubbing)', () => {
		const scrubTo = ( clientX: number ) => actions().seekPlayback( { clientX }, 'timeline' )

		beforeEach( () => {
			const timeline = document.createElement( 'div' )
			timeline.getBoundingClientRect = () => DOMRect.fromRect( { x: 0, y: 0, width: 100, height: 10 } )
			store.setState( { timelineContainerRef: timeline, controlsContainerRef: document.createElement( 'div' ), isSeeking: true } )
		} )

		it( 'caps the seek at the furthest point watched', async () => {
			store.setState( { options: { seekingforward: false }, maxTimeWatched: 30 } )

			await scrubTo( 80 )

			expect( beforeSeek[0].detail ).toEqual( { from: 10, to: 30, requestedTo: 80, source: 'timeline' } )
			expect( video.currentTime ).toBe( 30 )
		} )

		it( 'lands before an unplayable chapter', async () => {
			store.setState( { timelineChapters: CHAPTERS } )

			await scrubTo( 30 )

			expect( beforeSeek[0].detail ).toMatchObject( { to: 15, requestedTo: 30 } )
			expect( video.currentTime ).toBe( 15 )
		} )

		it( 'applies the forward restriction before the chapter skip', async () => {
			store.setState( { options: { seekingforward: false }, maxTimeWatched: 30, timelineChapters: CHAPTERS } )

			await scrubTo( 80 )

			expect( beforeSeek[0].detail ).toMatchObject( { to: 30, requestedTo: 80 } )
		} )

		it( 'does not seek when before:seek is prevented', async () => {
			preventSeeks()

			await scrubTo( 80 )

			expect( video.currentTime ).toBe( 10 )
		} )
	} )
} )
