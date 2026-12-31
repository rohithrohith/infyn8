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

export type FrameCanvas = HTMLCanvasElement | OffscreenCanvas

/** A canvas of the given size and its 2D context: an `OffscreenCanvas` when available, else a `<canvas>`. */
export function createCanvas (
	width: number,
	height: number,
	settings?: CanvasRenderingContext2DSettings,
): { canvas: FrameCanvas, context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D } {
	let canvas: FrameCanvas
	let context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null
	if ( typeof OffscreenCanvas !== 'undefined' ) {
		canvas = new OffscreenCanvas( width, height )
		context = canvas.getContext( '2d', settings )
	} else {
		canvas = document.createElement( 'canvas' )
		canvas.width = width
		canvas.height = height
		context = canvas.getContext( '2d', settings )
	}
	if ( !context ) throw new Error( 'A 2D canvas context is not available.' )
	return { canvas, context }
}

/** Reading pixels from a canvas with a cross-origin frame on it throws a `SecurityError`; that becomes `tainted`. */
export const toTaintedError = ( error: unknown ): unknown => (
	error instanceof DOMException && error.name === 'SecurityError' ? new MediaToolError( 'tainted', undefined, { cause: error } ) : error
)

/** Encodes the canvas as an image. Rejects with `tainted` when a cross-origin frame was drawn on it. */
export async function encodeCanvas ( canvas: FrameCanvas, { type = 'image/jpeg', quality = 0.85 }: Pick<FrameImageOptions, 'type' | 'quality'> = {} ): Promise<Blob> {
	try {
		if ( 'convertToBlob' in canvas ) return await canvas.convertToBlob( { type, quality } )
		return await new Promise<Blob>( ( resolve, reject ) => {
			canvas.toBlob( ( blob ) => ( blob ? resolve( blob ) : reject( new Error( 'Encoding the frame failed.' ) ) ), type, quality )
		} )
	} catch ( error ) {
		throw toTaintedError( error )
	}
}

/** The output size for a frame of `video`: one given side keeps the aspect ratio, neither is the native size. */
export function frameSize ( video: HTMLVideoElement, width?: number, height?: number ): [width: number, height: number] {
	const { videoWidth, videoHeight } = video
	return [
		Math.max( 1, Math.round( width ?? ( height ? ( height * videoWidth ) / videoHeight : videoWidth ) ) ),
		Math.max( 1, Math.round( height ?? ( width ? ( width * videoHeight ) / videoWidth : videoHeight ) ) ),
	]
}

/** Draws the video's current frame and encodes it. Throws `tainted` when the frame is cross-origin. */
export function encodeFrame ( video: HTMLVideoElement, { width, height, ...encoding }: FrameImageOptions = {} ): Promise<Blob> {
	const [outWidth, outHeight] = frameSize( video, width, height )
	const { canvas, context } = createCanvas( outWidth, outHeight )
	context.drawImage( video, 0, 0, outWidth, outHeight )
	return encodeCanvas( canvas, encoding )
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
