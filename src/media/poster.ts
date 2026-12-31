import { createCanvas, encodeFrame, frameSize, toTaintedError, type FrameImageOptions } from './capture'
import type { MediaHandle } from './handle'
import { enqueue, seek } from './internal'

export interface PickPosterOptions extends Pick<FrameImageOptions, 'width' | 'type' | 'quality'> {
	/** How many frames to compare, spread between 10% and 90% of the duration. Default `8`. */
	candidates?: number
	signal?: AbortSignal
}

export interface Poster {
	/** The chosen frame's time, in seconds. */
	time: number
	blob: Blob
}

// Candidates are scored on a downscale this wide; plenty to tell a detailed frame from a flat one.
const SCORE_WIDTH = 32
// Mean luminance, from 0 to 1, outside which a frame counts as black or white.
const MIN_MEAN = 0.15
const MAX_MEAN = 0.85
// Luminance variance below which a frame counts as flat (a fade, a title card on a plain background).
const MIN_VARIANCE = 0.001

/**
 * Picks a representative frame for a poster: among `candidates` frames between 10% and 90% of the duration, the
 * one with the most detail that is neither too dark nor too bright. Falls back to the middle frame when none
 * qualifies. Rejects with a `MediaToolError`: `tainted`, `aborted` or `disposed`.
 */
export function pickPoster ( media: MediaHandle, { candidates = 8, signal, ...image }: PickPosterOptions = {} ): Promise<Poster> {
	const { duration } = media
	const times = candidates > 1
		? Array.from( { length: candidates }, ( _, i ) => ( duration * ( 1 + ( 8 * i ) / ( candidates - 1 ) ) ) / 10 )
		: [duration / 2]

	return enqueue( media, async ( video, signals ) => {
		const [width, height] = frameSize( video, SCORE_WIDTH )
		const { context } = createCanvas( width, height, { willReadFrequently: true } )
		let best = { time: duration / 2, variance: MIN_VARIANCE }

		for ( const time of times ) {
			await seek( video, time, signals )
			context.drawImage( video, 0, 0, width, height )
			let data: Uint8ClampedArray
			try {
				data = context.getImageData( 0, 0, width, height ).data
			} catch ( error ) {
				throw toTaintedError( error )
			}

			let sum = 0
			let sumOfSquares = 0
			for ( let i = 0; i < data.length; i += 4 ) {
				const luminance = ( 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2] ) / 255
				sum += luminance
				sumOfSquares += luminance * luminance
			}
			const pixels = data.length / 4
			const mean = sum / pixels
			const variance = sumOfSquares / pixels - mean * mean
			if ( mean >= MIN_MEAN && mean <= MAX_MEAN && variance > best.variance ) best = { time, variance }
		}

		await seek( video, best.time, signals )
		return { time: best.time, blob: await encodeFrame( video, image ) }
	}, signal )
}
