import { MediaToolError } from './errors'
import type { MediaHandle } from './handle'
import { enqueue, seek } from './internal'

export interface FrameImageOptions {
	/** Output width in pixels. Given alone, the height follows the aspect ratio. Default: the video's width. */
	width?: number
	/** Output height in pixels. Given alone, the width follows the aspect ratio. Default: the video's height. */
	height?: number
	/** Default `'image/jpeg'`. */
	type?: 'image/jpeg' | 'image/png' | 'image/webp'
	/** Encoder quality from 0 to 1, for JPEG and WebP. Default `0.85`. */
	quality?: number
}

export interface CaptureFrameOptions extends FrameImageOptions {
	signal?: AbortSignal
}

/** Draws the video's current frame and encodes it. Throws `tainted` when the frame is cross-origin. */
export async function encodeFrame ( video: HTMLVideoElement, { width, height, type = 'image/jpeg', quality = 0.85 }: FrameImageOptions = {} ): Promise<Blob> {
	const { videoWidth, videoHeight } = video
	const outWidth = Math.max( 1, Math.round( width ?? ( height ? ( height * videoWidth ) / videoHeight : videoWidth ) ) )
	const outHeight = Math.max( 1, Math.round( height ?? ( width ? ( width * videoHeight ) / videoWidth : videoHeight ) ) )

	const draw = ( context: CanvasDrawImage | null ) => {
		if ( !context ) throw new Error( 'A 2D canvas context is not available.' )
		context.drawImage( video, 0, 0, outWidth, outHeight )
	}

	try {
		if ( typeof OffscreenCanvas !== 'undefined' ) {
			const canvas = new OffscreenCanvas( outWidth, outHeight )
			draw( canvas.getContext( '2d' ) )
			return await canvas.convertToBlob( { type, quality } )
		}

		const canvas = document.createElement( 'canvas' )
		canvas.width = outWidth
		canvas.height = outHeight
		draw( canvas.getContext( '2d' ) )
		return await new Promise<Blob>( ( resolve, reject ) => {
			canvas.toBlob( ( blob ) => ( blob ? resolve( blob ) : reject( new Error( 'Encoding the frame failed.' ) ) ), type, quality )
		} )
	} catch ( error ) {
		if ( error instanceof DOMException && error.name === 'SecurityError' ) throw new MediaToolError( 'tainted', undefined, { cause: error } )
		throw error
	}
}

/**
 * Captures the frame at `time` (seconds, clamped to the media) as an image. Captures on one handle run in call
 * order. Rejects with a `MediaToolError`: `tainted` for cross-origin media opened without `crossOrigin`,
 * `aborted`, `disposed` or `load-failed`.
 */
export function captureFrame ( media: MediaHandle, time: number, { signal, ...image }: CaptureFrameOptions = {} ): Promise<Blob> {
	return enqueue( media, async ( video, signals ) => {
		await seek( video, time, signals )
		return encodeFrame( video, image )
	}, signal )
}
