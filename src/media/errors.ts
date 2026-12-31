export type MediaToolErrorCode = 'load-failed' | 'unsupported-source' | 'tainted' | 'aborted' | 'timeout' | 'disposed' | 'too-large'

const DEFAULT_MESSAGES: Record<MediaToolErrorCode, string> = {
	'load-failed': 'The media failed to load. Check that the URL is reachable and the browser can play the format.',
	'unsupported-source': 'HLS (.m3u8) and DASH (.mpd) sources are not supported. Pass a regular file the browser plays natively, like MP4 or WebM.',
	tainted: 'The frame cannot be read because the media is cross-origin. Pass `crossOrigin: \'anonymous\'` and serve the media with CORS headers (Access-Control-Allow-Origin).',
	aborted: 'The operation was aborted.',
	timeout: 'The media did not load in time. Raise the `timeout` option or check the network.',
	disposed: 'The media handle was disposed.',
	'too-large': 'The output is larger than the browser allows.',
}

/** The error every `/media` function throws or rejects with. `code` says what went wrong. */
export class MediaToolError extends Error {
	readonly code: MediaToolErrorCode

	constructor ( code: MediaToolErrorCode, message = DEFAULT_MESSAGES[code], options?: { cause?: unknown } ) {
		super( message, options )
		this.name = 'MediaToolError'
		this.code = code
	}
}
