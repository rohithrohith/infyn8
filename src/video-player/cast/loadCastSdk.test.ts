import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createLogger, type LogEntry } from '../../shared/logger'
import type { CastWindow } from './castGlobals'

const win = window as CastWindow

// A fresh module per test, so the once-per-page singleton starts empty.
const importLoader = async () => {
	vi.resetModules()
	return import( './loadCastSdk' )
}

const castScripts = () => document.querySelectorAll( 'script[src*="cast_sender.js"]' )

// What the real SDK does once it has loaded.
const simulateSdkLoaded = () => {
	win.cast = { framework: { CastContext: { getInstance: () => ( { setOptions: () => {}, requestSession: () => Promise.resolve() } ) } } }
	win.chrome = { cast: { media: { DEFAULT_MEDIA_RECEIVER_APP_ID: 'CC1AD845' }, AutoJoinPolicy: { ORIGIN_SCOPED: 'origin_scoped' } } }
	win.__onGCastApiAvailable?.( true )
}

const collectingLogger = () => {
	const entries: LogEntry[] = []
	const logger = createLogger( () => ( { level: 'debug', handler: ( entry ) => entries.push( entry ) } ), 'video-player' )
	return { logger, entries }
}

describe( 'loadCastSdk', () => {
	beforeEach( () => {
		// jsdom is not Chromium; tests that need one opt in by setting `window.chrome`.
		delete win.chrome
		delete win.cast
		delete win.__onGCastApiAvailable
	} )

	afterEach( () => {
		for ( const script of castScripts() ) script.remove()
		delete win.chrome
		delete win.cast
		delete win.__onGCastApiAvailable
		vi.useRealTimers()
		vi.unstubAllGlobals()
	} )

	it( 'injects the sender script once for multiple players', async () => {
		win.chrome = {}
		const { loadCastSdk, CAST_SDK_URL } = await importLoader()

		const first = loadCastSdk()
		const second = loadCastSdk()

		expect( second ).toBe( first )
		expect( castScripts() ).toHaveLength( 1 )
		expect( castScripts()[0] ).toHaveAttribute( 'src', CAST_SDK_URL )

		simulateSdkLoaded()

		await expect( first ).resolves.toBe( true )
		await expect( loadCastSdk() ).resolves.toBe( true )
		expect( castScripts() ).toHaveLength( 1 )
	} )

	it( 'reuses a sender script already on the page', async () => {
		win.chrome = {}
		const { loadCastSdk, CAST_SDK_URL } = await importLoader()
		const existing = document.createElement( 'script' )
		existing.src = CAST_SDK_URL
		document.head.appendChild( existing )

		const loaded = loadCastSdk()
		simulateSdkLoaded()

		await expect( loaded ).resolves.toBe( true )
		expect( castScripts() ).toHaveLength( 1 )
	} )

	it( 'keeps a host page __onGCastApiAvailable callback working', async () => {
		win.chrome = {}
		const hostCallback = vi.fn()
		win.__onGCastApiAvailable = hostCallback
		const { loadCastSdk } = await importLoader()

		const loaded = loadCastSdk()
		simulateSdkLoaded()

		await expect( loaded ).resolves.toBe( true )
		expect( hostCallback ).toHaveBeenCalledWith( true )
	} )

	it( 'resolves false without a script outside Chromium', async () => {
		const { loadCastSdk } = await importLoader()

		await expect( loadCastSdk() ).resolves.toBe( false )
		expect( castScripts() ).toHaveLength( 0 )
	} )

	it( 'resolves false without a script during SSR', async () => {
		const { loadCastSdk } = await importLoader()
		vi.stubGlobal( 'window', undefined )

		await expect( loadCastSdk() ).resolves.toBe( false )
		vi.unstubAllGlobals()
		expect( castScripts() ).toHaveLength( 0 )
	} )

	it( 'resolves false when the SDK reports it is unavailable', async () => {
		win.chrome = {}
		const { loadCastSdk } = await importLoader()

		const loaded = loadCastSdk()
		win.__onGCastApiAvailable?.( false )

		await expect( loaded ).resolves.toBe( false )
	} )

	it( 'times out after 10s with a cast-scoped warning', async () => {
		vi.useFakeTimers()
		win.chrome = {}
		const { loadCastSdk } = await importLoader()
		const { logger, entries } = collectingLogger()

		const loaded = loadCastSdk( logger )
		await vi.advanceTimersByTimeAsync( 9_999 )
		expect( entries ).toHaveLength( 0 )
		await vi.advanceTimersByTimeAsync( 1 )

		await expect( loaded ).resolves.toBe( false )
		expect( entries ).toEqual( [expect.objectContaining( { level: 'warn', scope: 'video-player:cast' } )] )
	} )
} )
