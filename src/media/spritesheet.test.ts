import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installCanvasStubs, type CanvasStubs } from '../test/canvas'
import { completeSeeks, dispatchMediaEvent, installMediaStubs, setMediaState } from '../test/media'
import { openMedia, type MediaHandle } from './handle'
import { createSpritesheet } from './spritesheet'

describe( 'createSpritesheet', () => {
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

	it( 'draws one tile per interval into a grid and reports progress', async () => {
		const onProgress = vi.fn()
		const { blob, preview } = await createSpritesheet( media, { columns: 3, onProgress } )

		expect( canvas.draws.map( ( { x, y, width, height, time } ) => [x, y, width, height, time] ) ).toEqual( [
			[0, 0, 160, 90, 0],
			[160, 0, 160, 90, 2],
			[320, 0, 160, 90, 4],
			[0, 90, 160, 90, 6],
			[160, 90, 160, 90, 8],
		] )
		expect( onProgress.mock.calls ).toEqual( [[1, 5], [2, 5], [3, 5], [4, 5], [5, 5]] )
		expect( preview ).toEqual( { variant: 'spritesheet', interval: 2, columns: 3, rows: 2, thumbWidth: 160, thumbHeight: 90 } )
		expect( blob.type ).toBe( 'image/jpeg' )
	} )

	it( 'narrows the grid to the tile count', async () => {
		const { preview } = await createSpritesheet( media, { every: 5, width: 320 } )

		expect( preview ).toMatchObject( { interval: 5, columns: 2, rows: 1, thumbWidth: 320, thumbHeight: 180 } )
	} )

	it( 'writes a thumbnails VTT with one xywh cue per tile, the last ending at the duration', async () => {
		const sheet = await createSpritesheet( media, { every: 4, columns: 2 } )

		expect( sheet.toVtt( 'https://cdn.example.com/sheet.jpg' ) ).toBe( [
			'WEBVTT',
			'00:00:00.000 --> 00:00:04.000\nhttps://cdn.example.com/sheet.jpg#xywh=0,0,160,90',
			'00:00:04.000 --> 00:00:08.000\nhttps://cdn.example.com/sheet.jpg#xywh=160,0,160,90',
			'00:00:08.000 --> 00:00:10.000\nhttps://cdn.example.com/sheet.jpg#xywh=0,90,160,90',
		].join( '\n\n' ) + '\n' )
	} )

	it( 'rejects with too-large before drawing when a side would exceed 16384 px', async () => {
		await expect( createSpritesheet( media, { width: 4000 } ) ).rejects.toMatchObject( { code: 'too-large' } )
		expect( canvas.draws ).toHaveLength( 0 )
	} )
} )
