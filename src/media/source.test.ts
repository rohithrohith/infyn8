import { afterEach, describe, expect, it, vi } from 'vitest'
import { getSourceType, isFullscreenSupported, isPictureInPictureSupported, supportsNativeHls } from './source'

describe( 'getSourceType', () => {
	it( 'detects HLS by extension, query format or MIME type', () => {
		expect( getSourceType( 'https://example.com/a.m3u8?token=1' ) ).toBe( 'hls' )
		expect( getSourceType( 'https://example.com/manifest?format=m3u8' ) ).toBe( 'hls' )
		expect( getSourceType( 'https://example.com/stream', 'Application/X-MpegURL' ) ).toBe( 'hls' )
	} )

	it( 'detects DASH by extension or MIME type', () => {
		expect( getSourceType( 'https://example.com/a.mpd' ) ).toBe( 'dash' )
		expect( getSourceType( 'https://example.com/stream', 'application/dash+xml' ) ).toBe( 'dash' )
	} )

	it( 'treats everything else as native', () => {
		expect( getSourceType( 'https://example.com/a.mp4' ) ).toBe( 'native' )
		expect( getSourceType( 'clip', 'video/webm' ) ).toBe( 'native' )
	} )
} )

describe( 'support checks', () => {
	afterEach( () => {
		vi.restoreAllMocks()
		for ( const name of ['pictureInPictureEnabled', 'fullscreenEnabled', 'webkitFullscreenEnabled'] ) Reflect.deleteProperty( document, name )
	} )

	it( 'supportsNativeHls asks a <video> whether it plays HLS', () => {
		const canPlayType = vi.spyOn( HTMLMediaElement.prototype, 'canPlayType' ).mockReturnValue( 'maybe' )
		expect( supportsNativeHls() ).toBe( true )
		expect( canPlayType ).toHaveBeenCalledWith( 'application/vnd.apple.mpegurl' )

		canPlayType.mockReturnValue( '' )
		expect( supportsNativeHls() ).toBe( false )
	} )

	it( 'isPictureInPictureSupported follows the Picture-in-Picture API', () => {
		expect( isPictureInPictureSupported() ).toBe( false )
		Object.defineProperty( document, 'pictureInPictureEnabled', { configurable: true, value: true } )
		expect( isPictureInPictureSupported() ).toBe( true )
	} )

	it( 'isFullscreenSupported accepts the prefixed API', () => {
		Object.defineProperty( document, 'fullscreenEnabled', { configurable: true, value: false } )
		expect( isFullscreenSupported() ).toBe( false )
		Object.defineProperty( document, 'webkitFullscreenEnabled', { configurable: true, value: true } )
		expect( isFullscreenSupported() ).toBe( true )
	} )
} )
