import { describe, expect, it } from 'vitest'
import { createVideoPlayerStore } from '../store/videoPlayerStore'
import { installMediaStubs } from '../test/media'
import type { TrackProps } from '../types/video-player/player.types'
import { selectPublicState } from './state'

describe( 'selectPublicState', () => {
	it( 'maps -1 quality to auto and a level index to itself', () => {
		const store = createVideoPlayerStore()
		expect( selectPublicState( store.getState() ).quality ).toBe( 'auto' )

		store.setState( { currentQuality: 2 } )
		expect( selectPublicState( store.getState() ).quality ).toBe( 2 )
	} )

	it( 'counts a timeline drag as seeking', () => {
		const store = createVideoPlayerStore()
		store.setState( { draggingTime: 12 } )
		expect( selectPublicState( store.getState() ).seeking ).toBe( true )
	} )

	it( 'reports no chapter until one is announced, not the internal 0 default', () => {
		const store = createVideoPlayerStore()
		expect( selectPublicState( store.getState() ).currentChapterIndex ).toBe( -1 )

		store.setState( { announcedChapterIndex: 1 } )
		expect( selectPublicState( store.getState() ).currentChapterIndex ).toBe( 1 )
	} )

	it( 'exposes caption tracks by textTracks index, and the active one only while enabled', () => {
		const restoreMedia = installMediaStubs()
		try {
			const video = document.createElement( 'video' )
			video.addTextTrack( 'chapters', 'Chapters' )
			const english = video.addTextTrack( 'subtitles', 'English', 'en' )
			const store = createVideoPlayerStore()
			store.setState( { videoElement: video, tracks: [english as TrackProps], selectedTrack: english, areCaptionsEnabled: true } )

			const { captions } = selectPublicState( store.getState() )
			expect( captions.tracks ).toEqual( [{ id: 1, label: 'English', language: 'en', kind: 'subtitles' }] )
			expect( captions.activeTrack ).toBe( captions.tracks[0] )

			store.setState( { areCaptionsEnabled: false } )
			expect( selectPublicState( store.getState() ).captions ).toMatchObject( { enabled: false, activeTrack: null } )
		} finally {
			restoreMedia()
		}
	} )

	it( 'maps a MediaError-like value to code and message, and any other truthy error to unknown', () => {
		const store = createVideoPlayerStore()
		store.setState( { error: { code: 4, message: 'unsupported' } } )
		expect( selectPublicState( store.getState() ).error ).toEqual( { code: 4, message: 'unsupported' } )

		store.setState( { error: true } )
		expect( selectPublicState( store.getState() ).error ).toEqual( { code: 'unknown', message: '' } )
	} )
} )

describe( 'getPublicState', () => {
	it( 'keeps the same object while only internal fields change', () => {
		const store = createVideoPlayerStore()
		const before = store.getPublicState()

		store.setState( { openPopperCount: 3, mousePositionOnTimeline: { timelinePercent: 0.5 } } )

		expect( store.getPublicState() ).toBe( before )
	} )

	it( 'returns a new object with the change, sharing unchanged nested objects', () => {
		const store = createVideoPlayerStore()
		const before = store.getPublicState()

		store.setState( { currentTime: 5, error: true } )
		const afterError = store.getPublicState()
		store.setState( { currentTime: 6, error: true } )
		const after = store.getPublicState()

		expect( after ).not.toBe( before )
		expect( after.currentTime ).toBe( 6 )
		expect( after.captions ).toBe( before.captions )
		expect( after.error ).toBe( afterError.error )
	} )
} )
