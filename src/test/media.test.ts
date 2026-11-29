import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatchMediaEvent, installMediaStubs, setMediaState } from './media'

const jsdomPlay = Object.getOwnPropertyDescriptor( HTMLMediaElement.prototype, 'play' )

describe( 'media stubs', () => {
	let restore: () => void
	let video: HTMLVideoElement

	beforeEach( () => {
		restore = installMediaStubs()
		video = document.createElement( 'video' )
	} )

	afterEach( () => restore() )

	it( 'play resolves, unpauses and dispatches play', async () => {
		const onPlay = vi.fn()
		video.addEventListener( 'play', onPlay )

		await expect( video.play() ).resolves.toBeUndefined()

		expect( video.paused ).toBe( false )
		expect( onPlay ).toHaveBeenCalledTimes( 1 )
	} )

	it( 'pause pauses and dispatches pause', async () => {
		const onPause = vi.fn()
		video.addEventListener( 'pause', onPause )
		await video.play()

		video.pause()

		expect( video.paused ).toBe( true )
		expect( onPause ).toHaveBeenCalledTimes( 1 )
	} )

	it( 'exposes settable state and load resets it', () => {
		setMediaState( video, { duration: 120, readyState: 4 } )
		video.currentTime = 30

		expect( video.duration ).toBe( 120 )
		expect( video.readyState ).toBe( 4 )
		expect( video.currentTime ).toBe( 30 )

		video.load()

		expect( video.currentTime ).toBe( 0 )
		expect( Number.isNaN( video.duration ) ).toBe( true )
	} )

	it( 'dispatchMediaEvent emits the given event', () => {
		const onTimeUpdate = vi.fn()
		video.addEventListener( 'timeupdate', onTimeUpdate )
		document.body.append( video )
		expect( video ).toBeInTheDocument()

		dispatchMediaEvent( video, 'timeupdate' )

		expect( onTimeUpdate ).toHaveBeenCalledTimes( 1 )
		video.remove()
	} )

	it( 'restore puts the jsdom implementation back', () => {
		restore()
		restore = () => {}

		expect( Object.getOwnPropertyDescriptor( HTMLMediaElement.prototype, 'play' ) ).toEqual( jsdomPlay )
	} )
} )
