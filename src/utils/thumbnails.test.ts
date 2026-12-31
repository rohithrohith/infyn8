import { describe, expect, it } from 'vitest'
import { getSpritesheetThumbnailStyle } from './thumbnails'

describe( 'getSpritesheetThumbnailStyle', () => {
	it( 'cuts the tile for the time from the default grid', () => {
		expect( getSpritesheetThumbnailStyle( 45, { variant: 'spritesheet', src: 'sheet.jpg' } ) ).toMatchObject( {
			backgroundPosition: '-320px -90px',
			backgroundSize: '3200px 1530px',
		} )
	} )

	// The timeline preview defaults to 'native'; the chapters list must agree, or a video src becomes a CSS background.
	it( 'returns no tile when the variant is omitted or native', () => {
		expect( getSpritesheetThumbnailStyle( 45, { src: 'movie.mp4' } ) ).toBeNull()
		expect( getSpritesheetThumbnailStyle( 45, { variant: 'native', src: 'movie.mp4' } ) ).toBeNull()
	} )
} )
