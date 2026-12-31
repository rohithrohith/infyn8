import { MediaToolError } from './errors'
import type { MediaHandle } from './handle'

export interface HandleState {
	video: HTMLVideoElement
	/** The object URL made for a `File` or `Blob`, revoked on dispose. */
	objectUrl: string | null
	/** The tail of the handle's work queue; each task starts after the previous one settles. */
	queue: Promise<unknown>
	/** Aborted, with a `disposed` error, when the handle is disposed. */
	disposal: AbortController
}

export const handleStates = new WeakMap<MediaHandle, HandleState>()

// A rAF or video frame callback never fires in a background tab, so the wait for a presented frame is capped.
const FRAME_WAIT_MS = 100

// Signals abort with a MediaToolError (disposal, timeout); anything else is the caller's own signal.
const abortError = ( signal: AbortSignal ): MediaToolError =>
	signal.reason instanceof MediaToolError ? signal.reason : new MediaToolError( 'aborted', undefined, { cause: signal.reason } )

export function throwIfAborted ( signals: Array<AbortSignal | undefined> ): void {
	const aborted = signals.find( ( signal ) => signal?.aborted )
	if ( aborted ) throw abortError( aborted )
}

/** Resolves when `type` fires on the video. Rejects on a media error, or when one of `signals` aborts. */
export function waitForEvent ( video: HTMLVideoElement, type: string, signals: Array<AbortSignal | undefined> ): Promise<void> {
	return new Promise( ( resolve, reject ) => {
		const cleanup = new AbortController()
		const settle = ( error?: MediaToolError ) => {
			cleanup.abort()
			if ( error ) reject( error )
			else resolve()
		}
		const options = { signal: cleanup.signal }

		video.addEventListener( type, () => settle(), options )
		video.addEventListener( 'error', () => settle( new MediaToolError( 'load-failed', undefined, { cause: video.error } ) ), options )
		for ( const signal of signals ) {
			if ( signal?.aborted ) return settle( abortError( signal ) )
			signal?.addEventListener( 'abort', () => settle( abortError( signal ) ), options )
		}
	} )
}

// After `seeked`, some browsers still paint the previous frame for a moment; drawing waits for the new one.
const framePresented = ( video: HTMLVideoElement ): Promise<void> => new Promise( ( resolve ) => {
	setTimeout( resolve, FRAME_WAIT_MS )
	if ( typeof video.requestVideoFrameCallback === 'function' ) {
		video.requestVideoFrameCallback( () => resolve() )
	} else {
		requestAnimationFrame( () => requestAnimationFrame( () => resolve() ) )
	}
} )

/** Seeks to `time`, clamped to `[0, duration - 0.001]`, and waits until that frame is presented. */
export async function seek ( video: HTMLVideoElement, time: number, signals: Array<AbortSignal | undefined> ): Promise<void> {
	const target = Math.min( Math.max( time || 0, 0 ), Math.max( video.duration - 0.001, 0 ) )
	if ( video.currentTime === target && !video.seeking ) return

	const seeked = waitForEvent( video, 'seeked', signals )
	video.currentTime = target
	await seeked
	await framePresented( video )
}

/**
 * Runs `task` on the handle's video once every earlier task has settled, so concurrent callers never seek over
 * each other. Rejects with `disposed` once the handle is disposed, and with `aborted` when `signal` aborts.
 */
export function enqueue<T> (
	media: MediaHandle,
	task: ( video: HTMLVideoElement, signals: Array<AbortSignal | undefined> ) => Promise<T>,
	signal?: AbortSignal,
): Promise<T> {
	const state = handleStates.get( media )
	if ( !state ) return Promise.reject( new TypeError( 'Not a media handle; create one with openMedia().' ) )

	const signals = [state.disposal.signal, signal]
	const run = state.queue.then( () => {
		throwIfAborted( signals )
		return task( state.video, signals )
	} )
	state.queue = run.catch( () => {} )
	return run
}
