// @vitest-environment node
import { describe, expect, it } from 'vitest'

describe( '@infyn8/react/media on the server', () => {
	it( 'imports without browser globals, and the support checks report false', async () => {
		expect( typeof document ).toBe( 'undefined' )

		const media = await import( '.' )

		expect( media.supportsNativeHls() ).toBe( false )
		expect( media.isPictureInPictureSupported() ).toBe( false )
		expect( media.isFullscreenSupported() ).toBe( false )
	} )
} )
