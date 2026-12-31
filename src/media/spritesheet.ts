import type { SpritesheetOptions } from '../utils/thumbnails'
import { formatTime } from '../utils/time'
import { createCanvas, encodeCanvas, type FrameImageOptions } from './capture'
import { MediaToolError } from './errors'
import type { MediaHandle } from './handle'
import { enqueue, seek } from './internal'

export interface CreateSpritesheetOptions extends Pick<FrameImageOptions, 'type' | 'quality'> {
	/** Seconds between tiles. Default `2`, the player's preview interval. */
	every?: number
	/** Tiles per row. Default `10`. */
	columns?: number
	/** Tile width in pixels; the height follows the aspect ratio. Default `160`. */
	width?: number
	signal?: AbortSignal
	/** Called after each tile is drawn. */
	onProgress?: ( done: number, total: number ) => void
}

/** The player's `preview` options for a spritesheet, without the image `src`. */
export type SpritesheetPreview = Required<Pick<SpritesheetOptions, 'interval' | 'columns' | 'rows' | 'thumbWidth' | 'thumbHeight'>> & {
	variant: 'spritesheet'
}

export interface Spritesheet {
	/** The sheet image: tiles left to right, then top to bottom. */
	blob: Blob
	/** Pass to the player's `preview` prop with `src` added: `{ ...preview, src: URL.createObjectURL( blob ) }`. */
	preview: SpritesheetPreview
	/** A thumbnails WebVTT file, one `imageUrl#xywh=x,y,w,h` cue per tile, for other players or for upload. */
	toVtt ( imageUrl: string ): string
}

// Browsers cap a canvas side at 16384 px (some lower); a bigger sheet can't be drawn.
const MAX_SIDE = 16384

const vttTimestamp = ( seconds: number ): string => {
	const ms = Math.round( seconds * 1000 )
	return `${formatTime( Math.floor( ms / 1000 ), { pad: true, hours: 'always' } )}.${String( ms % 1000 ).padStart( 3, '0' )}`
}

/**
 * Draws a tile every `every` seconds into one spritesheet image, for the player's hover previews. Rejects with a
 * `MediaToolError`: `too-large` when the sheet would exceed 16384 px on a side, `tainted`, `aborted` or `disposed`.
 *
 * @example
 * const { blob, preview } = await createSpritesheet( media )
 * <VideoPlayer preview={{ ...preview, src: URL.createObjectURL( blob ) }} />
 */
export async function createSpritesheet (
	media: MediaHandle,
	{ every = 2, columns = 10, width = 160, type, quality, signal, onProgress }: CreateSpritesheetOptions = {},
): Promise<Spritesheet> {
	const { duration } = media
	const total = Math.max( 1, Math.ceil( duration / every ) )
	const sheetColumns = Math.min( columns, total )
	const rows = Math.ceil( total / sheetColumns )
	const thumbHeight = Math.max( 1, Math.round( width / media.aspectRatio ) )
	const sheetWidth = sheetColumns * width
	const sheetHeight = rows * thumbHeight

	if ( sheetWidth > MAX_SIDE || sheetHeight > MAX_SIDE ) {
		throw new MediaToolError(
			'too-large',
			`The spritesheet would be ${sheetWidth}×${sheetHeight} px, over the ${MAX_SIDE} px limit. Use a larger \`every\` or a smaller \`width\`.`,
		)
	}

	const blob = await enqueue( media, async ( video, signals ) => {
		const { canvas, context } = createCanvas( sheetWidth, sheetHeight )
		for ( let index = 0; index < total; index++ ) {
			await seek( video, index * every, signals )
			context.drawImage( video, ( index % sheetColumns ) * width, Math.floor( index / sheetColumns ) * thumbHeight, width, thumbHeight )
			onProgress?.( index + 1, total )
		}
		return encodeCanvas( canvas, { type, quality } )
	}, signal )

	return {
		blob,
		preview: { variant: 'spritesheet', interval: every, columns: sheetColumns, rows, thumbWidth: width, thumbHeight },
		toVtt: ( imageUrl ) => {
			const cues = Array.from( { length: total }, ( _, index ) => {
				const x = ( index % sheetColumns ) * width
				const y = Math.floor( index / sheetColumns ) * thumbHeight
				const end = Math.min( ( index + 1 ) * every, duration )
				return `${vttTimestamp( index * every )} --> ${vttTimestamp( end )}\n${imageUrl}#xywh=${x},${y},${width},${thumbHeight}`
			} )
			return `${['WEBVTT', ...cues].join( '\n\n' )}\n`
		},
	}
}
