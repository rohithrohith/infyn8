import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installCanvasStubs, type CanvasStubs } from '../test/canvas'
import { completeSeeks, dispatchMediaEvent, installMediaStubs, setMediaState } from '../test/media'
import { captureFrame } from './capture'
import { openMedia, type MediaHandle } from './handle'

describe( 'captureFrame', () => {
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
		vi.unstubAllGlobals()
	} )

	it( 'concurrent captures run in call order, each drawing its own frame', async () => {
		const order: number[] = []
		const captures = [4, 1, 7].map( ( time ) => captureFrame( media, time ).then( () => order.push( time ) ) )

		await Promise.all( captures )

		expect( order ).toEqual( [4, 1, 7] )
		expect( canvas.draws.map( ( draw ) => draw.time ) ).toEqual( [4, 1, 7] )
	} )

	it( 'clamps the time to the start and just before the end', async () => {
		await captureFrame( media, 3 )
		await captureFrame( media, -5 )
		await captureFrame( media, 99 )

		expect( canvas.draws.map( ( draw ) => draw.time ) ).toEqual( [3, 0, 10 - 0.001] )
	} )

	it( 'keeps the aspect ratio when only one side is given, and defaults to the native size', async () => {
		await captureFrame( media, 1, { width: 320 } )
		await captureFrame( media, 1, { height: 90 } )
		await captureFrame( media, 1 )

		expect( canvas.draws.map( ( { width, height } ) => [width, height] ) ).toEqual( [[320, 180], [160, 90], [1920, 1080]] )
	} )

	it( 'encodes as JPEG by default, or the requested type', async () => {
		expect( ( await captureFrame( media, 1 ) ).type ).toBe( 'image/jpeg' )
		expect( ( await captureFrame( media, 1, { type: 'image/webp' } ) ).type ).toBe( 'image/webp' )
	} )

	it( 'uses OffscreenCanvas when available', async () => {
		const convertToBlob = vi.fn( async ( { type }: ImageEncodeOptions ) => new Blob( [], { type } ) )
		const drawImage = vi.fn()
		vi.stubGlobal( 'OffscreenCanvas', class {
			getContext = () => ( { drawImage } )
			convertToBlob = convertToBlob
		} )

		await captureFrame( media, 1, { width: 640, type: 'image/png', quality: 0.5 } )

		expect( drawImage ).toHaveBeenCalledWith( expect.any( HTMLVideoElement ), 0, 0, 640, 360 )
		expect( convertToBlob ).toHaveBeenCalledWith( { type: 'image/png', quality: 0.5 } )
		expect( canvas.draws ).toHaveLength( 0 )
	} )

	it( 'maps a SecurityError while encoding to tainted', async () => {
		canvas.failEncodingWith( new DOMException( 'Tainted canvases may not be exported.', 'SecurityError' ) )

		await expect( captureFrame( media, 1 ) ).rejects.toMatchObject( { code: 'tainted' } )
	} )

	it( 'dispose() rejects the running and queued captures', async () => {
		const captures = [captureFrame( media, 1 ), captureFrame( media, 2 )]
		media.dispose()

		for ( const capture of captures ) await expect( capture ).rejects.toMatchObject( { code: 'disposed' } )
		await expect( captureFrame( media, 3 ) ).rejects.toMatchObject( { code: 'disposed' } )
		expect( canvas.draws ).toHaveLength( 0 )
	} )

	it( 'an aborted capture rejects without blocking the next one', async () => {
		const controller = new AbortController()
		const aborted = captureFrame( media, 1, { signal: controller.signal } )
		const next = captureFrame( media, 2 )
		controller.abort()

		await expect( aborted ).rejects.toMatchObject( { code: 'aborted' } )
		await expect( next ).resolves.toBeInstanceOf( Blob )
		expect( canvas.draws.map( ( draw ) => draw.time ) ).toEqual( [2] )
	} )
} )
