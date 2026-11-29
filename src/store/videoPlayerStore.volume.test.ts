import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installMediaStubs } from '../test/media'
import { createVideoPlayerStore } from './videoPlayerStore'

describe( 'video player volume actions', () => {
	let restoreMedia: () => void
	let store: ReturnType<typeof createVideoPlayerStore>
	let video: HTMLVideoElement

	const actions = () => store.getState().actions

	beforeEach( () => {
		restoreMedia = installMediaStubs()
		video = document.createElement( 'video' )
		store = createVideoPlayerStore()
		store.setState( { videoElement: video } )
	} )

	afterEach( () => {
		restoreMedia()
	} )

	it( 'muting keeps the real volume, and unmuting plays at it again', () => {
		actions().setVolume( 0.6 )

		actions().toggleMute()
		expect( video ).toMatchObject( { muted: true, volume: 0.6 } )
		expect( store.getState() ).toMatchObject( { isMuted: true, volume: 0.6 } )

		actions().toggleMute()
		expect( video ).toMatchObject( { muted: false, volume: 0.6 } )
		expect( store.getState() ).toMatchObject( { isMuted: false, volume: 0.6 } )
	} )

	it( 'unmuting after the volume was set to 0 restores the last audible volume', () => {
		actions().setVolume( 0.4 )
		actions().setVolume( 0 )
		expect( store.getState() ).toMatchObject( { isMuted: true, volume: 0 } )

		actions().toggleMute()

		expect( video ).toMatchObject( { muted: false, volume: 0.4 } )
		expect( store.getState() ).toMatchObject( { isMuted: false, volume: 0.4 } )
	} )

	it( 'unmuting after stepping the volume down to 0 restores the last step above 0', () => {
		video.volume = 0.1
		actions().stepVolume( -0.05 )
		actions().stepVolume( -0.05 )
		expect( video.volume ).toBe( 0 )

		actions().toggleMute()

		expect( video.volume ).toBe( 0.05 )
	} )

	it( 'unmuting restores 0.5 when the player started at volume 0', () => {
		store.setState( { defaults: { volume: 0 } } )
		actions().loadDefaults()
		expect( video ).toMatchObject( { muted: true, volume: 0 } )

		actions().toggleMute()

		expect( video ).toMatchObject( { muted: false, volume: 0.5 } )
	} )
} )
