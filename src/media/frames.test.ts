import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installCanvasStubs, type CanvasStubs } from '../test/canvas'
import { completeSeeks, dispatchMediaEvent, installMediaStubs, setMediaState } from '../test/media'
import { extractFrames, type ExtractFramesOptions } from './frames'
import { openMedia, type MediaHandle } from './handle'

describe( 'extractFrames', () => {
	let restoreMedia: () => void
	let canvas: CanvasStubs
	let media: MediaHandle

	const collect = async ( options: ExtractFramesOptions ) => {
		const frames = []
		for await ( const frame of extractFrames( media, options ) ) frames.push( frame )
		return frames
	}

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

	it( 'throws a TypeError unless exactly one valid selection is given', () => {
		for ( const options of [{}, { every: 2, count: 3 }, { every: 0 }, { count: 2.5 }, { count: 0 }] ) {
			expect( () => extractFrames( media, options as ExtractFramesOptions ) ).toThrow( TypeError )
		}
	} )

	it( '`count` samples the middle of each segment', async () => {
		const frames = await collect( { count: 4 } )

		expect( frames.map( ( { index, time } ) => [index, time] ) ).toEqual( [[0, 1.25], [1, 3.75], [2, 6.25], [3, 8.75]] )
		expect( canvas.draws.map( ( draw ) => draw.time ) ).toEqual( [1.25, 3.75, 6.25, 8.75] )
	} )

	it( '`every` starts at 0; `times` are kept as given and clamped when drawn', async () => {
		expect( ( await collect( { every: 3 } ) ).map( ( frame ) => frame.time ) ).toEqual( [0, 3, 6, 9] )

		canvas.draws.length = 0
		expect( ( await collect( { times: [5, 20], width: 320 } ) ).map( ( frame ) => frame.time ) ).toEqual( [5, 20] )
		expect( canvas.draws ).toMatchObject( [{ time: 5, width: 320, height: 180 }, { time: 10 - 0.001 }] )
	} )

	it( 'breaking out of the loop stops after the current frame', async () => {
		for await ( const frame of extractFrames( media, { count: 5 } ) ) {
			expect( frame.index ).toBe( 0 )
			break
		}
		await new Promise( ( resolve ) => setTimeout( resolve, 20 ) )

		expect( canvas.draws ).toHaveLength( 1 )
	} )

	it( 'aborting rejects the next frame with aborted', async () => {
		const controller = new AbortController()
		const frames = extractFrames( media, { count: 5, signal: controller.signal } )

		await frames.next()
		controller.abort()

		await expect( frames.next() ).rejects.toMatchObject( { code: 'aborted' } )
		expect( canvas.draws ).toHaveLength( 1 )
	} )
} )
