import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { dispatchMediaEvent, installMediaStubs, setMediaState } from '../test/media'
import type { VideoPlayerEvent } from '../video-player/events'
import type { TimelineChapter } from '../types/video-player/player.types'
import { createVideoPlayerStore } from './videoPlayerStore'

// 0-20 playable, 20-40 unplayable, 40-70 and 70-100 playable.
const CHAPTERS: TimelineChapter[] = [
	{ id: 'intro', title: 'Intro', startTime: 0, endTime: 20 },
	{ id: 'locked', title: 'Locked', startTime: 20, endTime: 40, playable: false },
	{ id: 'middle', title: 'Middle', startTime: 40, endTime: 70 },
	{ id: 'end', title: 'End', startTime: 70, endTime: 100 },
]

describe( 'video player keyboard actions', () => {
	let restoreMedia: () => void
	let store: ReturnType<typeof createVideoPlayerStore>
	let video: HTMLVideoElement
	let beforeSeek: VideoPlayerEvent<'before:seek'>[]

	const actions = () => store.getState().actions
	const at = ( currentTime: number ) => setMediaState( video, { currentTime } )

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

	describe( 'stepVolume', () => {
		it( 'rounds to 2 decimals', () => {
			video.volume = 0.7
			actions().stepVolume( 0.1 )
			actions().stepVolume( 0.1 )

			expect( video.volume ).toBe( 0.9 )
			expect( store.getState().volume ).toBe( 0.9 )
		} )

		it( 'clamps to 0-1, muting at 0', () => {
			video.volume = 0.95
			actions().stepVolume( 0.1 )
			expect( video.volume ).toBe( 1 )

			video.volume = 0.05
			actions().stepVolume( -0.1 )
			expect( video.volume ).toBe( 0 )
			expect( store.getState().isMuted ).toBe( true )
		} )
	} )

	describe( 'speedUp / speedDown', () => {
		beforeEach( () => {
			store.setState( { playbackRateOptions: [2, 0.5, 1, 1.5], playbackRate: 1 } )
		} )

		it( 'moves to the next value in playbackRateOptions, in numeric order', () => {
			actions().speedUp()
			expect( store.getState().playbackRate ).toBe( 1.5 )

			actions().speedDown()
			actions().speedDown()
			expect( store.getState().playbackRate ).toBe( 0.5 )
		} )

		it( 'stays at either end', () => {
			store.setState( { playbackRate: 2 } )
			actions().speedUp()
			expect( store.getState().playbackRate ).toBe( 2 )
		} )

		it( 'moves to the nearest option from a rate not in the list', () => {
			store.setState( { playbackRate: 1.25 } )
			actions().speedDown()
			expect( store.getState().playbackRate ).toBe( 1 )
		} )
	} )

	it( 'seekToPercent, seekToStart and seekToEnd seek with the given source and return the signed seconds moved', () => {
		expect( actions().seekToPercent( 70, 'keyboard' ) ).toBe( 60 )
		expect( actions().seekToStart( 'keyboard' ) ).toBe( -70 )
		expect( actions().seekToEnd( 'keyboard' ) ).toBe( 100 )

		expect( beforeSeek.map( ( e ) => [e.detail.to, e.detail.source] ) ).toEqual( [[70, 'keyboard'], [0, 'keyboard'], [100, 'keyboard']] )
	} )

	describe( 'frameStep', () => {
		it( 'steps 1/30 s while paused', () => {
			actions().frameStep( 1, 'keyboard' )
			expect( video.currentTime ).toBeCloseTo( 10 + 1 / 30 )

			actions().frameStep( -1, 'keyboard' )
			expect( video.currentTime ).toBeCloseTo( 10 )
		} )

		it( 'does nothing while playing', () => {
			setMediaState( video, { paused: false } )

			expect( actions().frameStep( 1 ) ).toBe( 0 )
			expect( beforeSeek ).toEqual( [] )
		} )
	} )

	describe( 'chapters', () => {
		beforeEach( () => {
			store.setState( { timelineChapters: CHAPTERS } )
		} )

		it( 'nextChapter skips unplayable chapters', () => {
			actions().nextChapter( 'keyboard' )

			expect( beforeSeek[0].detail ).toMatchObject( { to: 40, source: 'keyboard' } )
		} )

		it( 'nextChapter does nothing in the last chapter', () => {
			at( 80 )

			expect( actions().nextChapter() ).toBe( 0 )
			expect( beforeSeek ).toEqual( [] )
		} )

		it( 'prevChapter restarts the current chapter, or goes to the previous playable one near its start', () => {
			at( 80 )
			actions().prevChapter()
			expect( video.currentTime ).toBe( 70 )

			at( 41 )
			actions().prevChapter()
			expect( video.currentTime ).toBe( 0 )
		} )

		it( 'seeks through seekTo, so before:seek can cancel it', () => {
			store.emitter.on( 'before:seek', ( e ) => e.preventDefault() )

			expect( actions().nextChapter() ).toBe( 0 )
			expect( video.currentTime ).toBe( 10 )
		} )
	} )

	describe( 'handleKeyDown', () => {
		const press = ( init: KeyboardEventInit ) => {
			const event = new KeyboardEvent( 'keydown', { bubbles: true, cancelable: true, ...init } )
			document.body.addEventListener( 'keydown', ( e ) => actions().handleKeyDown( e as KeyboardEvent ), { once: true } )
			document.body.dispatchEvent( event )
			return event
		}

		it( 'runs the bound action with source keyboard and shows the seek flash', () => {
			const event = press( { key: 'l' } )

			expect( beforeSeek[0].detail ).toMatchObject( { from: 10, to: 20, source: 'keyboard' } )
			expect( store.getState().seekFlash ).toEqual( { side: 'right', amount: 10 } )
			expect( event.defaultPrevented ).toBe( true )
		} )

		it( 'fires before:shortcut on the player emitter', () => {
			store.emitter.on( 'before:shortcut', ( e ) => e.preventDefault() )

			press( { key: 'l' } )

			expect( beforeSeek ).toEqual( [] )
		} )
	} )
} )
