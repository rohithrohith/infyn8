/** Hover thumbnails for the timeline: tiles cut from one spritesheet image, or a second `<video>`. */
export interface SpritesheetOptions {
	/** `'spritesheet'`: tiles cut from one image. `'native'`: a second `<video>` seeked to the hovered time. Default `'native'`. */
	variant?: 'spritesheet' | 'native'
	/** The spritesheet image, or the video for `'native'`. No thumbnail without it. */
	src?: string
	/** Seconds between spritesheet tiles. Default 2. */
	interval?: number
	/** Tiles per spritesheet row. Default 20. */
	columns?: number
	/** Tile rows in the spritesheet. Default 17. */
	rows?: number
	/** Tile and thumbnail width in px. Default 160. */
	thumbWidth?: number
	/** Tile and thumbnail height in px. Default 90. */
	thumbHeight?: number
}

/** Inline styles that show one spritesheet tile as an element's background. Sizes are in px. */
export interface SpritesheetThumbnailStyle {
	backgroundImage: string
	backgroundPosition: string
	backgroundSize: string
	width: number
	height: number
}

/**
 * The styles that show the spritesheet tile for `time`. `null` unless `variant` is `'spritesheet'` and `src` is
 * set, so a video `src` never becomes a CSS background.
 */
export function getSpritesheetThumbnailStyle ( time: number, options: SpritesheetOptions ): SpritesheetThumbnailStyle | null {
	if ( options.variant !== 'spritesheet' || !options.src ) return null

	const {
		src,
		interval = 2,
		columns = 20,
		rows = 17,
		thumbWidth = 160,
		thumbHeight = 90,
	} = options

	const frameIndex = Math.floor( time / interval )
	const col = frameIndex % columns
	const row = Math.floor( frameIndex / columns )

	return {
		backgroundImage: `url("${src}")`,
		backgroundPosition: `-${col * thumbWidth}px -${row * thumbHeight}px`,
		backgroundSize: `${columns * thumbWidth}px ${rows * thumbHeight}px`,
		width: thumbWidth,
		height: thumbHeight,
	}
}
