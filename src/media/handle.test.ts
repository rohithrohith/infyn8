import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatchMediaEvent, installMediaStubs, setMediaState } from '../test/media'
import { MediaToolError } from './errors'
import { openMedia } from './handle'
import { getMediaMetadata } from './metadata'

const videos = () => document.querySelectorAll( 'video' )

// Fires `loadeddata` on the handle's <video> with a 1920×1080, 10 s file.
const load = () => {
	const video = videos()[0]
	setMediaState( video, { duration: 10, videoWidth: 1920, videoHeight: 1080, readyState: 2 } )
	dispatchMediaEvent( video, 'loadeddata' )
	return video
}

const rejection = ( promise: Promise<unknown> ) => promise.then( () => { throw new Error( 'resolved' ) }, ( error: unknown ) => error )

describe( 'openMedia', () => {
	let restore: () => void
	const createObjectURL = vi.fn( () => 'blob:clip' )
	const revokeObjectURL = vi.fn()

	beforeEach( () => {
		restore = installMediaStubs()
		Object.assign( URL, { createObjectURL, revokeObjectURL } )
	} )

	afterEach( () => {
		restore()
		vi.clearAllMocks()
		document.body.replaceChildren()
	} )

	it( 'rejects HLS and DASH sources without creating an element', async () => {
		for ( const source of ['https://example.com/a.m3u8', 'https://example.com/a.mpd', new File( [], 'a.m3u8' ), new Blob( [], { type: 'application/dash+xml' } )] ) {
			await expect( openMedia( source ) ).rejects.toMatchObject( { code: 'unsupported-source' } )
		}
		expect( videos() ).toHaveLength( 0 )
		expect( createObjectURL ).not.toHaveBeenCalled()
	} )

	it( 'resolves after loadeddata with the metadata, from a hidden, muted, attached <video>', async () => {
		const opening = openMedia( 'https://example.com/a.mp4', { crossOrigin: 'anonymous' } )
		const video = videos()[0]

		expect( video.isConnected ).toBe( true )
		expect( video ).toHaveAttribute( 'aria-hidden', 'true' )
		expect( video.style.opacity ).toBe( '0' )
		expect( video.muted ).toBe( true )
		expect( video.crossOrigin ).toBe( 'anonymous' )
		expect( video.src ).toBe( 'https://example.com/a.mp4' )

		load()
		await expect( opening ).resolves.toMatchObject( { src: 'https://example.com/a.mp4', duration: 10, width: 1920, height: 1080, aspectRatio: 16 / 9, disposed: false } )
	} )

	it( 'rejects with load-failed on a media error and removes the element', async () => {
		const opening = openMedia( new File( [], 'a.mp4' ) )
		dispatchMediaEvent( videos()[0], 'error' )

		const error = await rejection( opening )
		expect( error ).toBeInstanceOf( MediaToolError )
		expect( error ).toMatchObject( { code: 'load-failed' } )
		expect( videos() ).toHaveLength( 0 )
		expect( revokeObjectURL ).toHaveBeenCalledWith( 'blob:clip' )
	} )

	it( 'rejects with timeout when the first frame takes too long, and cleans up', async () => {
		await expect( openMedia( 'https://example.com/a.mp4', { timeout: 5 } ) ).rejects.toMatchObject( { code: 'timeout' } )
		expect( videos() ).toHaveLength( 0 )
	} )

	it( 'rejects with aborted when the signal aborts, before or while loading', async () => {
		await expect( openMedia( 'https://example.com/a.mp4', { signal: AbortSignal.abort() } ) ).rejects.toMatchObject( { code: 'aborted' } )
		expect( videos() ).toHaveLength( 0 )

		const controller = new AbortController()
		const opening = openMedia( 'https://example.com/a.mp4', { signal: controller.signal } )
		controller.abort( 'user' )

		await expect( opening ).rejects.toMatchObject( { code: 'aborted', cause: 'user' } )
		expect( videos() ).toHaveLength( 0 )
	} )

	it( 'dispose() removes the element, revokes the object URL and is safe to call twice', async () => {
		const opening = openMedia( new Blob( [], { type: 'video/mp4' } ) )
		load()
		const media = await opening

		media.dispose()
		media.dispose()

		expect( media.disposed ).toBe( true )
		expect( videos() ).toHaveLength( 0 )
		expect( revokeObjectURL ).toHaveBeenCalledOnce()
	} )

	it( 'getMediaMetadata reads the metadata and disposes of the media', async () => {
		const reading = getMediaMetadata( 'https://example.com/a.mp4' )
		load()

		await expect( reading ).resolves.toEqual( { duration: 10, width: 1920, height: 1080, aspectRatio: 16 / 9 } )
		expect( videos() ).toHaveLength( 0 )
	} )
} )
