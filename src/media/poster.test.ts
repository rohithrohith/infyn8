import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installCanvasStubs, type CanvasStubs } from '../test/canvas'
import { completeSeeks, dispatchMediaEvent, installMediaStubs, setMediaState } from '../test/media'
import { openMedia, type MediaHandle } from './handle'
import { pickPoster } from './poster'

const grey = ( value: number ): [number, number, number] => [value, value, value]
// Alternating pixels: a mean halfway between `low` and `high`, with a high variance.
const detail = ( low: number, high: number ) => ( pixel: number ) => grey( pixel % 2 ? high : low )

describe( 'pickPoster', () => {
	let restoreMedia: () => void
	let canvas: CanvasStubs
	let media: MediaHandle

	beforeEach( async () => {
		restoreMedia = installMediaStubs()
		canvas = installCanvasStubs()

		const opening = openMedia( 'https://example.com/a.mp4' )
		const video = document.querySelector( 'video' )!
		completeSeeks( video )
		setMediaState( video, { duration: 10, videoWidth: 1920, videoHeight: 1080, readyState: 2 } )
		dispatchMediaEvent( video, 'loadeddata' )
		media = await opening
	} )

	afterEach( () => {
		media.dispose()
		canvas.restore()
		restoreMedia()
	} )

	it( 'scores candidates between 10% and 90% on a small downscale and encodes only the most detailed one', async () => {
		canvas.setPixels( ( time, pixel ) => ( {
			1: grey( 0 ),
			3: grey( 250 ),
			5: grey( 128 ),
			7: detail( 50, 200 )( pixel ),
			9: detail( 100, 140 )( pixel ),
		}[time] ?? grey( 0 ) ) )

		const poster = await pickPoster( media, { candidates: 5, width: 640 } )

		expect( poster.time ).toBe( 7 )
		expect( canvas.draws.map( ( { width, height, time } ) => [width, height, time] ) ).toEqual( [
			[32, 18, 1], [32, 18, 3], [32, 18, 5], [32, 18, 7], [32, 18, 9],
			[640, 360, 7],
		] )
	} )

	it( 'skips detailed frames that are too dark or too bright', async () => {
		canvas.setPixels( ( time, pixel ) => ( {
			1: detail( 0, 60 )( pixel ),
			3: detail( 195, 255 )( pixel ),
			5: detail( 100, 140 )( pixel ),
		}[time] ?? grey( 128 ) ) )

		expect( ( await pickPoster( media, { candidates: 5 } ) ).time ).toBe( 5 )
	} )

	it( 'falls back to the middle frame when no candidate qualifies', async () => {
		const poster = await pickPoster( media )

		expect( poster.time ).toBe( 5 )
		expect( canvas.draws.at( -1 ) ).toMatchObject( { width: 1920, height: 1080, time: 5 } )
	} )
} )
