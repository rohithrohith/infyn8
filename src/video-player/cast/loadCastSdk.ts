import { createLogger, type Logger } from '../../shared/logger'
import { castWindow } from './castGlobals'

export const CAST_SDK_URL = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1'
export const CAST_SDK_TIMEOUT_MS = 10_000

const defaultLogger = createLogger( undefined, 'video-player' )

// One load per page, shared by every player.
let pending: Promise<boolean> | null = null

// The Cast sender SDK only works in Chromium-based browsers, which all expose `window.chrome`.
const isChromium = (): boolean => typeof castWindow().chrome === 'object'

const isSdkReady = (): boolean => Boolean( castWindow().cast?.framework && castWindow().chrome?.cast )

function inject ( logger: Logger ): Promise<boolean> {
	return new Promise( ( resolve ) => {
		if ( isSdkReady() ) {
			resolve( true )
			return
		}

		const win = castWindow()
		const previousCallback = win.__onGCastApiAvailable
		let settled = false
		const settle = ( available: boolean ) => {
			if ( settled ) return
			settled = true
			clearTimeout( timer )
			resolve( available )
		}

		const timer = setTimeout( () => {
			logger.warn( `Cast SDK did not load within ${CAST_SDK_TIMEOUT_MS / 1000}s` )
			settle( false )
		}, CAST_SDK_TIMEOUT_MS )

		// Keep any callback the host page set, so its own Cast setup still runs.
		win.__onGCastApiAvailable = ( isAvailable ) => {
			previousCallback?.( isAvailable )
			settle( isAvailable )
		}

		if ( document.querySelector( `script[src="${CAST_SDK_URL}"]` ) ) return

		const script = document.createElement( 'script' )
		script.src = CAST_SDK_URL
		script.async = true
		script.onerror = () => {
			logger.warn( 'Cast SDK failed to load' )
			settle( false )
		}
		document.head.appendChild( script )
	} )
}

/**
 * Loads the Cast sender SDK once per page and resolves `true` when it is available. Resolves `false` without
 * loading anything during SSR or outside Chromium, and `false` with a warning if the SDK is not ready within 10s.
 */
export function loadCastSdk ( logger: Logger = defaultLogger ): Promise<boolean> {
	if ( typeof window === 'undefined' || typeof document === 'undefined' || !isChromium() ) return Promise.resolve( false )

	pending ??= inject( logger.child( 'cast' ) )
	return pending
}
