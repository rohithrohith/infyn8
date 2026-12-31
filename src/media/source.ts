export const HLS_MIME_TYPE = 'application/vnd.apple.mpegurl'

const HLS_TYPES = [HLS_MIME_TYPE, 'application/x-mpegurl']

const DASH_TYPE = 'application/dash+xml'

export type SourceType = 'hls' | 'dash' | 'native'

/**
 * How a source plays: `'hls'` for a URL containing `.m3u8` or `format=m3u8`, or an HLS MIME type; `'dash'` for a
 * URL containing `.mpd` or `application/dash+xml`; `'native'` for anything else (a regular file like MP4 or WebM).
 */
export function getSourceType ( src: string, type?: string ): SourceType {
	const mimeType = type?.toLowerCase()
	if ( ( !!mimeType && HLS_TYPES.includes( mimeType ) ) || src.includes( '.m3u8' ) || src.includes( 'format=m3u8' ) ) return 'hls'
	if ( mimeType === DASH_TYPE || src.includes( '.mpd' ) ) return 'dash'
	return 'native'
}

/** The browser plays HLS in a `<video>` without hls.js (Safari, iOS). `false` on the server. */
export function supportsNativeHls (): boolean {
	return typeof document !== 'undefined' && document.createElement( 'video' ).canPlayType( HLS_MIME_TYPE ) !== ''
}

/** The browser has the Picture-in-Picture API. `false` on the server. */
export function isPictureInPictureSupported (): boolean {
	return typeof document !== 'undefined' && 'pictureInPictureEnabled' in document
}

type PrefixedFullscreenDocument = Document & { webkitFullscreenEnabled?: boolean }

/** The page may put an element in fullscreen (the element Fullscreen API, prefixed or not). `false` on the server. */
export function isFullscreenSupported (): boolean {
	if ( typeof document === 'undefined' ) return false
	const doc: PrefixedFullscreenDocument = document
	return !!( doc.fullscreenEnabled || doc.webkitFullscreenEnabled )
}
