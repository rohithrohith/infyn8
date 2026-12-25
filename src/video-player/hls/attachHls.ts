import type Hls from 'hls.js'
import type { ErrorData } from 'hls.js'
import type { Logger } from '../../shared/logger'
import type { QualityLevel } from '../../types/video-player/player.types'
import { levelLabel } from './quality'

const HLS_MIME_TYPE = 'application/vnd.apple.mpegurl'

const HLS_TYPES = [HLS_MIME_TYPE, 'application/x-mpegurl']

const isHlsSource = ( src: string, type?: string ): boolean =>
	( !!type && HLS_TYPES.includes( type.toLowerCase() ) ) || src.includes( '.m3u8' ) || src.includes( 'format=m3u8' )

// iPhone: no MediaSource, only ManagedMediaSource. hls.js would run over it and turn off AirPlay.
const onlyManagedMediaSource = (): boolean => !( 'MediaSource' in window ) && 'ManagedMediaSource' in window

export interface AttachHlsOptions {
	video: HTMLVideoElement
	src: string
	/** The source's MIME type; an HLS type marks a URL without `.m3u8` as HLS. */
	type?: string
	logger: Logger
	/** The hls.js instance is created and attached. Never called for native playback. */
	onInstance: ( hls: Hls ) => void
	onLevels: ( levels: QualityLevel[] ) => void
	/** The level now playing, and whether ABR (auto) picked it. */
	onLevelSwitched: ( level: number, auto: boolean ) => void
	onError: ( data: ErrorData ) => void
	/**
	 * A fatal error the player gave up on; hls.js has stopped loading. The instance stays attached, since
	 * destroying it reloads the `<video>` (its `emptied` clears the store error).
	 */
	onFatalError: ( data: ErrorData ) => void
}

// The install hint is page-wide, so it is logged once however many players hit it.
let missingWarned = false

async function loadHls ( logger: Logger ): Promise<typeof Hls | null> {
	try {
		return ( await import( 'hls.js' ) ).default
	} catch ( error ) {
		if ( !missingWarned ) {
			missingWarned = true
			logger.warn( 'hls.js is not installed, falling back to native HLS playback. Run `npm install hls.js` to play HLS streams in every browser.', error )
		}
		return null
	}
}

const toQualityLevel = ( level: { height: number, width: number, bitrate: number }, index: number ): QualityLevel => ( {
	index,
	height: level.height,
	width: level.width,
	bitrate: level.bitrate,
	// The default English label; the menus format their own with the player's strings.
	label: levelLabel( level ),
} )

function createInstance ( HlsClass: typeof Hls, options: AttachHlsOptions ): Hls {
	const { video, src, logger } = options
	// liveDurationInfinity: a live playlist reports `video.duration` as Infinity, as native HLS does, instead of
	// a finite duration that grows with the playlist. That's what marks the source as live (and hides the timeline).
	const hls = new HlsClass( { enableWorker: true, lowLatencyMode: true, liveDurationInfinity: true } )

	hls.on( HlsClass.Events.MANIFEST_PARSED, ( _, data ) => options.onLevels( data.levels.map( toQualityLevel ) ) )
	hls.on( HlsClass.Events.LEVEL_SWITCHED, ( _, data ) => options.onLevelSwitched( data.level, hls.autoLevelEnabled ) )

	// One media recovery per buffered fragment, so a stream that keeps failing to decode can't loop.
	let recoveredMedia = false
	hls.on( HlsClass.Events.FRAG_BUFFERED, () => { recoveredMedia = false } )

	hls.on( HlsClass.Events.ERROR, ( _, data ) => {
		options.onError( data )

		if ( !data.fatal ) {
			logger.warn( `Recoverable HLS error: ${data.details}`, data )
			return
		}

		logger.error( `Fatal HLS error (${data.type}): ${data.details}`, data )
		// Network errors are fatal only after hls.js's own load retries, so they aren't retried again here.
		if ( data.type === HlsClass.ErrorTypes.MEDIA_ERROR && !recoveredMedia ) {
			recoveredMedia = true
			hls.recoverMediaError()
			return
		}
		options.onFatalError( data )
	} )

	hls.loadSource( src )
	hls.attachMedia( video )
	return hls
}

/**
 * Plays `src` on `video`. Non-HLS sources, and HLS on iPhone (native playback keeps AirPlay), are set as `video.src`.
 * Otherwise hls.js is imported on demand, even where the browser also plays HLS itself. If it isn't installed,
 * or can't run in this browser, falls back to `video.src` (warning once when it isn't installed).
 * Returns a detach function that destroys the instance, or discards it if hls.js is still loading.
 */
export function attachHls ( options: AttachHlsOptions ): () => void {
	const { video, src, type, logger } = options

	if ( !isHlsSource( src, type ) || ( onlyManagedMediaSource() && video.canPlayType( HLS_MIME_TYPE ) !== '' ) ) {
		video.src = src
		return () => {}
	}

	let detached = false
	let hls: Hls | null = null

	void loadHls( logger ).then( ( HlsClass ) => {
		if ( detached ) return

		if ( !HlsClass?.isSupported() ) {
			video.src = src
			return
		}

		hls = createInstance( HlsClass, options )
		options.onInstance( hls )
	} )

	return () => {
		detached = true
		hls?.destroy()
		hls = null
	}
}
