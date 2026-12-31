import { encodeFrame, type CaptureFrameOptions } from './capture'
import type { MediaHandle } from './handle'
import { enqueue, seek } from './internal'

/** Which frames to extract: exactly one of `every`, `count` or `times`. */
export type FrameSelection =
	| { /** Seconds between frames, starting at 0. */ every: number, count?: never, times?: never }
	| { /** Frames spread evenly over the media, each from the middle of its segment. */ count: number, every?: never, times?: never }
	| { /** The times, in seconds, to extract. */ times: number[], every?: never, count?: never }

export type ExtractFramesOptions = FrameSelection & CaptureFrameOptions

export interface ExtractedFrame {
	index: number
	/** The requested time, in seconds. */
	time: number
	blob: Blob
}

async function* frames ( media: MediaHandle, times: number[], { signal, ...image }: CaptureFrameOptions ): AsyncGenerator<ExtractedFrame> {
	for ( const [index, time] of times.entries() ) {
		const blob = await enqueue( media, async ( video, signals ) => {
			await seek( video, time, signals )
			return encodeFrame( video, image )
		}, signal )
		yield { index, time, blob }
	}
}

/**
 * Extracts frames as images, one at a time and in order. Each frame takes its turn in the handle's queue, so
 * other captures on the same handle can run in between. Breaking out of the loop, or aborting `signal`, stops
 * after the current frame; an abort rejects with `aborted`. Throws a `TypeError` unless exactly one of `every`,
 * `count` or `times` is given.
 *
 * @example
 * for await ( const { time, blob } of extractFrames( media, { count: 10, width: 320 } ) ) {
 *   thumbnails.push( { time, url: URL.createObjectURL( blob ) } )
 * }
 */
export function extractFrames ( media: MediaHandle, { every, count, times, ...options }: ExtractFramesOptions ): AsyncGenerator<ExtractedFrame> {
	if ( [every, count, times].filter( ( value ) => value !== undefined ).length !== 1 ) {
		throw new TypeError( 'extractFrames() takes exactly one of `every`, `count` or `times`.' )
	}
	const { duration } = media
	let selected = times ?? []
	if ( every !== undefined ) {
		if ( !( every > 0 ) ) throw new TypeError( '`every` must be a positive number of seconds.' )
		selected = Array.from( { length: Math.ceil( duration / every ) }, ( _, i ) => i * every )
	}
	if ( count !== undefined ) {
		if ( !( Number.isInteger( count ) && count > 0 ) ) throw new TypeError( '`count` must be a positive integer.' )
		// The middle of each segment, which skips the black frame many videos start with.
		selected = Array.from( { length: count }, ( _, i ) => ( ( i + 0.5 ) * duration ) / count )
	}

	return frames( media, selected, options )
}
