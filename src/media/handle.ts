import { MediaToolError } from './errors'
import { handleStates, throwIfAborted, waitForEvent, type HandleState } from './internal'
import { getSourceType } from './source'

/** A URL of a regular media file (MP4, WebM, anything a `<video>` plays natively), or a local file. */
export type MediaInput = string | File | Blob

export interface OpenMediaOptions {
	/** The `crossOrigin` of the internal `<video>`. Cross-origin media needs `'anonymous'` (and CORS headers) for frames to be readable. */
	crossOrigin?: 'anonymous' | 'use-credentials' | null
	/** Milliseconds to wait for the first frame before rejecting with `timeout`. Default `15000`. */
	timeout?: number
	signal?: AbortSignal
}

/** An open media file, passed to the `/media` functions. Call `dispose()` when done to free the decoder. */
export interface MediaHandle {
	/** The URL the media loads from; an object URL for a `File` or `Blob`. */
	readonly src: string
	/** In seconds. */
	readonly duration: number
	/** The video's intrinsic width in pixels; `0` for audio. */
	readonly width: number
	/** The video's intrinsic height in pixels; `0` for audio. */
	readonly height: number
	/** `width / height`; `0` for audio. */
	readonly aspectRatio: number
	readonly disposed: boolean
	/** Rejects queued work with `disposed` and frees the media. Safe to call more than once. */
	dispose (): void
}

const DEFAULT_TIMEOUT = 15000

function release ( { video, objectUrl }: HandleState ): void {
	video.remove()
	video.removeAttribute( 'src' )
	video.load()
	if ( objectUrl ) URL.revokeObjectURL( objectUrl )
}

/**
 * Opens a media file for the `/media` tools. Resolves once the first frame can be decoded, with the duration and
 * size filled in. Rejects with a `MediaToolError`: `unsupported-source` for HLS and DASH, `load-failed`, `timeout`
 * or `aborted`.
 */
export async function openMedia ( source: MediaInput, { crossOrigin = null, timeout = DEFAULT_TIMEOUT, signal }: OpenMediaOptions = {} ): Promise<MediaHandle> {
	const isUrl = typeof source === 'string'
	const sourceType = isUrl ? getSourceType( source ) : getSourceType( 'name' in source ? source.name : '', source.type )
	if ( sourceType !== 'native' ) throw new MediaToolError( 'unsupported-source' )
	throwIfAborted( [signal] )

	const src = isUrl ? source : URL.createObjectURL( source )
	const video = document.createElement( 'video' )
	video.muted = true
	video.playsInline = true
	video.preload = 'auto'
	// Must be set before `src`, or the request goes out without CORS and frames can't be read.
	if ( crossOrigin ) video.crossOrigin = crossOrigin
	// Some browsers don't decode frames for a detached video, so it is attached, out of sight.
	video.setAttribute( 'aria-hidden', 'true' )
	Object.assign( video.style, { position: 'fixed', top: '0', left: '0', width: '1px', height: '1px', opacity: '0', pointerEvents: 'none' } )
	document.body.append( video )

	const state: HandleState = { video, objectUrl: isUrl ? null : src, queue: Promise.resolve(), disposal: new AbortController() }
	const timer = new AbortController()
	const timeoutId = setTimeout( () => timer.abort( new MediaToolError( 'timeout' ) ), timeout )

	try {
		const loaded = waitForEvent( video, 'loadeddata', [signal, timer.signal] )
		video.src = src
		await loaded
	} catch ( error ) {
		release( state )
		throw error
	} finally {
		clearTimeout( timeoutId )
	}

	const { duration, videoWidth: width, videoHeight: height } = video
	const handle: MediaHandle = {
		src,
		duration,
		width,
		height,
		aspectRatio: height ? width / height : 0,
		get disposed () {
			return state.disposal.signal.aborted
		},
		dispose () {
			if ( state.disposal.signal.aborted ) return
			state.disposal.abort( new MediaToolError( 'disposed' ) )
			release( state )
		},
	}
	handleStates.set( handle, state )
	return handle
}
