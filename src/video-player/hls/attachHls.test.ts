import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createLogger, type LogEntry } from '../../shared/logger'
import { FakeHls, manifestLevels } from '../../test/hls'
import type { AttachHlsOptions } from './attachHls'

const hlsModule = vi.fn( () => ( { default: FakeHls } ) )

// A fresh module per test, so the once-per-page warning and the `hls.js` import start over.
const importAttachHls = async () => {
	vi.resetModules()
	vi.doMock( 'hls.js', hlsModule )
	return ( await import( './attachHls' ) ).attachHls
}

const flush = () => new Promise( ( resolve ) => setTimeout( resolve, 20 ) )

const setup = ( overrides: Partial<AttachHlsOptions> = {} ) => {
	const entries: LogEntry[] = []
	const logger = createLogger( () => ( { level: 'debug', handler: ( entry ) => entries.push( entry ) } ), 'video-player:hls' )
	const options: AttachHlsOptions = {
		video: document.createElement( 'video' ),
		src: 'https://example.com/stream.m3u8',
		logger,
		onInstance: vi.fn(),
		onLevels: vi.fn(),
		onLevelSwitched: vi.fn(),
		onError: vi.fn(),
		onFatalError: vi.fn(),
		...overrides,
	}
	return { options, warnings: () => entries.filter( ( entry ) => entry.level === 'warn' ) }
}

describe( 'attachHls', () => {
	beforeEach( () => {
		FakeHls.reset()
		hlsModule.mockClear()
	} )

	afterEach( () => {
		vi.doUnmock( 'hls.js' )
		vi.unstubAllGlobals()
	} )

	it( 'creates one instance for an HLS source and reports its levels and ABR switches', async () => {
		const attachHls = await importAttachHls()
		const { options } = setup()

		attachHls( options )
		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )

		const [hls] = FakeHls.instances
		// Otherwise hls.js gives a live playlist a finite, growing duration and the player can't tell it's live.
		expect( hls.config ).toMatchObject( { liveDurationInfinity: true } )
		expect( hls.loadSource ).toHaveBeenCalledWith( options.src )
		expect( hls.attachMedia ).toHaveBeenCalledWith( options.video )
		expect( options.onInstance ).toHaveBeenCalledWith( hls )

		hls.emit( FakeHls.Events.MANIFEST_PARSED, { levels: manifestLevels } )
		expect( options.onLevels ).toHaveBeenCalledWith( [
			{ index: 0, height: 360, width: 640, bitrate: 800_000, label: '360p' },
			{ index: 1, height: 720, width: 1280, bitrate: 2_500_000, label: '720p' },
		] )

		hls.emit( FakeHls.Events.LEVEL_SWITCHED, { level: 1 } )
		expect( options.onLevelSwitched ).toHaveBeenCalledWith( 1, true )
	} )

	it( 'destroys the instance on detach', async () => {
		const attachHls = await importAttachHls()
		const detach = attachHls( setup().options )
		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )

		detach()

		expect( FakeHls.instances[0].destroy ).toHaveBeenCalledOnce()
	} )

	it( 'discards a load that finishes after detach', async () => {
		const attachHls = await importAttachHls()
		const stale = setup()
		const current = setup( { src: 'https://example.com/other.m3u8' } )

		attachHls( stale.options )()
		attachHls( current.options )
		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )
		await flush()

		expect( FakeHls.instances ).toHaveLength( 1 )
		expect( FakeHls.instances[0].loadSource ).toHaveBeenCalledWith( 'https://example.com/other.m3u8' )
		expect( stale.options.onInstance ).not.toHaveBeenCalled()
		expect( stale.options.video.getAttribute( 'src' ) ).toBeNull()
	} )

	it( 'falls back to native playback and warns once when hls.js is not installed', async () => {
		const attachHls = await importAttachHls()
		vi.doMock( 'hls.js', () => {
			throw new Error( 'Cannot find module \'hls.js\'' )
		} )
		const first = setup()
		const second = setup( { logger: createLogger( () => ( { level: 'debug', handler: () => {} } ) ) } )

		attachHls( first.options )
		await vi.waitFor( () => expect( first.options.video.src ).toBe( first.options.src ) )
		attachHls( second.options )
		await vi.waitFor( () => expect( second.options.video.src ).toBe( second.options.src ) )

		expect( first.warnings() ).toHaveLength( 1 )
		expect( first.warnings()[0].message ).toContain( 'npm install hls.js' )
		expect( second.options.onInstance ).not.toHaveBeenCalled()
	} )

	it.each( ['maybe', 'probably'] as const )( 'uses hls.js even when canPlayType returns "%s"', async ( answer ) => {
		const attachHls = await importAttachHls()
		const { options } = setup()
		vi.spyOn( options.video, 'canPlayType' ).mockReturnValue( answer )

		attachHls( options )
		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )

		expect( FakeHls.instances[0].loadSource ).toHaveBeenCalledWith( options.src )
		expect( options.video.getAttribute( 'src' ) ).toBeNull()
	} )

	it( 'keeps native playback without importing hls.js where only ManagedMediaSource exists', async () => {
		const attachHls = await importAttachHls()
		vi.stubGlobal( 'ManagedMediaSource', class {} )
		const { options } = setup()
		vi.spyOn( options.video, 'canPlayType' ).mockReturnValue( 'maybe' )

		attachHls( options )
		await flush()

		expect( options.video.src ).toBe( options.src )
		expect( hlsModule ).not.toHaveBeenCalled()
		expect( FakeHls.instances ).toHaveLength( 0 )
	} )

	it( 'sets non-HLS sources directly without importing hls.js', async () => {
		const attachHls = await importAttachHls()
		const { options } = setup( { src: 'https://example.com/video.mp4' } )

		attachHls( options )
		await flush()

		expect( options.video.src ).toBe( options.src )
		expect( hlsModule ).not.toHaveBeenCalled()
	} )

	it( 'an HLS type makes a URL without `.m3u8` play through hls.js', async () => {
		const attachHls = await importAttachHls()
		const { options } = setup( { src: 'https://lorem.video/hls/bunny/', type: 'application/x-mpegURL' } )

		attachHls( options )
		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )

		expect( FakeHls.instances[0].loadSource ).toHaveBeenCalledWith( options.src )
		expect( options.video.getAttribute( 'src' ) ).toBeNull()
	} )

	it( 'falls back to native playback when hls.js is installed but unsupported', async () => {
		const attachHls = await importAttachHls()
		FakeHls.supported = false
		const { options } = setup()

		attachHls( options )

		await vi.waitFor( () => expect( options.video.src ).toBe( options.src ) )
		expect( FakeHls.instances ).toHaveLength( 0 )
	} )

	it.each( [
		[FakeHls.ErrorTypes.NETWORK_ERROR, 'manifestLoadError'],
		[FakeHls.ErrorTypes.OTHER_ERROR, 'internalException'],
	] )( 'gives up on a fatal %s without retrying', async ( type, details ) => {
		const attachHls = await importAttachHls()
		const { options } = setup()
		attachHls( options )
		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )
		const [hls] = FakeHls.instances
		const data = { fatal: true, type, details }

		hls.emit( FakeHls.Events.ERROR, data )

		expect( options.onError ).toHaveBeenCalledWith( data )
		expect( options.onFatalError ).toHaveBeenCalledWith( data )
		expect( hls.startLoad ).not.toHaveBeenCalled()
	} )

	it( 'recovers a fatal media error once per buffered fragment, then gives up', async () => {
		const attachHls = await importAttachHls()
		const { options } = setup()
		attachHls( options )
		await vi.waitFor( () => expect( FakeHls.instances ).toHaveLength( 1 ) )
		const [hls] = FakeHls.instances
		const mediaError = { fatal: true, type: FakeHls.ErrorTypes.MEDIA_ERROR, details: 'bufferAppendError' }

		hls.emit( FakeHls.Events.ERROR, mediaError )
		hls.emit( FakeHls.Events.FRAG_BUFFERED, {} )
		hls.emit( FakeHls.Events.ERROR, mediaError )
		expect( hls.recoverMediaError ).toHaveBeenCalledTimes( 2 )
		expect( options.onFatalError ).not.toHaveBeenCalled()

		hls.emit( FakeHls.Events.ERROR, mediaError )
		expect( hls.recoverMediaError ).toHaveBeenCalledTimes( 2 )
		expect( options.onFatalError ).toHaveBeenCalledWith( mediaError )
	} )
} )
