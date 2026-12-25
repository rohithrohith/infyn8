import { vi, type Mock } from 'vitest'

/**
 * A stand-in for the `hls.js` default export, for `vi.mock( 'hls.js', () => ( { default: FakeHls } ) )`.
 * Every constructed instance is kept in `FakeHls.instances`; `emit` fires a handler registered with `on`.
 */
export class FakeHls {
	static instances: FakeHls[] = []
	static supported = true
	static isSupported = () => FakeHls.supported
	static Events = { MANIFEST_PARSED: 'hlsManifestParsed', LEVEL_SWITCHED: 'hlsLevelSwitched', FRAG_BUFFERED: 'hlsFragBuffered', ERROR: 'hlsError' }
	static ErrorTypes = { NETWORK_ERROR: 'networkError', MEDIA_ERROR: 'mediaError', OTHER_ERROR: 'otherError' }

	static reset (): void {
		FakeHls.instances = []
		FakeHls.supported = true
	}

	autoLevelEnabled = true
	currentLevel = -1
	loadSource: Mock = vi.fn()
	attachMedia: Mock = vi.fn()
	destroy: Mock = vi.fn()
	startLoad: Mock = vi.fn()
	recoverMediaError: Mock = vi.fn()
	config: Record<string, unknown>
	#handlers = new Map<string, ( event: string, data: unknown ) => void>()

	constructor ( config: Record<string, unknown> = {} ) {
		this.config = config
		FakeHls.instances.push( this )
	}

	on ( event: string, handler: ( event: string, data: unknown ) => void ): void {
		this.#handlers.set( event, handler )
	}

	emit ( event: string, data: unknown ): void {
		this.#handlers.get( event )?.( event, data )
	}
}

export const manifestLevels = [
	{ height: 360, width: 640, bitrate: 800_000 },
	{ height: 720, width: 1280, bitrate: 2_500_000 },
]
