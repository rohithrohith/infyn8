import type { LogLevel } from '@infyn8/react'
import type { KeyboardOptions, VideoPlayerProps } from '@infyn8/react/video-player'
import { HINDI_STRINGS } from './hindiStrings'
import { LAYOUT_PRESETS, QA_COMPONENTS, type LayoutPreset } from './overrides'
import { DEFAULT_SOURCE_ID, findSource, type PlaygroundSource } from './sources'

export type KeyboardMode = 'focus' | 'hover' | 'global' | 'off'

export type InspectorGroup = 'source' | 'timeline' | 'appearance' | 'behaviour' | 'debug'

export type DevTab = 'events' | 'state' | 'media'

export interface PlaygroundConfig {
	/** A bundled source's id, or 'custom' for the user's own media. */
	source: string
	controls: boolean
	keyboard: KeyboardMode
	cast: boolean
	controlsHideDelay: number
	/** Empty: the theme's default accent. */
	accent: string
	hindi: boolean
	layout: LayoutPreset
	customComponents: boolean
	logLevel: LogLevel
	timelineEvents: boolean
	lockedChapter: boolean
	timelinePreview: boolean
	restrictSeekForward: boolean
	sideBySide: boolean
	strictMode: boolean
	openGroups: InspectorGroup[]
	devTab: DevTab
}

export const DEFAULT_CONFIG: PlaygroundConfig = {
	source: DEFAULT_SOURCE_ID,
	controls: true,
	keyboard: 'focus',
	cast: false,
	controlsHideDelay: 5000,
	accent: '',
	hindi: false,
	layout: 'default',
	customComponents: false,
	logLevel: 'warn',
	timelineEvents: true,
	lockedChapter: false,
	timelinePreview: true,
	restrictSeekForward: false,
	sideBySide: false,
	strictMode: true,
	openGroups: ['source', 'timeline'],
	devTab: 'events',
}


const STORAGE_KEY = 'infyn8-qa-playground'

// Kept per browser, so a reload on the phone keeps the setup under test.
export function loadConfig (): PlaygroundConfig {
	try {
		const saved: unknown = JSON.parse( localStorage.getItem( STORAGE_KEY ) ?? 'null' )
		if ( typeof saved !== 'object' || saved === null ) return DEFAULT_CONFIG
		// Known keys only, so ones from older versions (`theme`) drop out on the next save.
		const known = Object.entries( saved ).filter( ( [key] ) => key in DEFAULT_CONFIG )
		const config: PlaygroundConfig = { ...DEFAULT_CONFIG, ...Object.fromEntries( known ) }
		// The user's own media isn't kept, and older versions saved other values (`'hls'`): back to the default source.
		return findSource( config.source ) ? config : { ...config, source: DEFAULT_SOURCE_ID }
	} catch {
		return DEFAULT_CONFIG
	}
}

export function saveConfig ( config: PlaygroundConfig ) {
	try {
		localStorage.setItem( STORAGE_KEY, JSON.stringify( config ) )
	} catch {
		// Storage unavailable (private mode); the playground still works for this session.
	}
}

const KEYBOARD: Record<KeyboardMode, false | KeyboardOptions> = {
	focus: { scope: 'focus' },
	hover: { scope: 'hover' },
	global: { scope: 'global' },
	off: false,
}

/** The `<VideoPlayer>` props a config maps to. Children (tracks, custom bar) are built by the slot. */
export function toPlayerProps ( config: PlaygroundConfig, source: PlaygroundSource ): Omit<VideoPlayerProps, 'ref' | 'children'> {
	// Off, the chapters come from the source's chapters track instead (see PlayerSlot).
	const chapters = config.lockedChapter
		? ( source.chapters ?? [] ).map( ( chapter, index ) => index === 1 ? { ...chapter, playable: false, className: 'pg-locked-chapter' } : chapter )
		: []

	return {
		src: source.src,
		type: source.type,
		poster: source.poster,
		// Cross-origin tracks need it; the user's own URL may come from a host without CORS headers.
		crossOrigin: source.credit ? 'anonymous' : undefined,
		controls: config.controls,
		keyboard: KEYBOARD[config.keyboard],
		cast: config.cast,
		controlsHideDelay: config.controlsHideDelay,
		theme: config.accent ? { accent: config.accent } : undefined,
		strings: config.hindi ? HINDI_STRINGS : undefined,
		layout: LAYOUT_PRESETS[config.layout],
		components: config.customComponents ? QA_COMPONENTS : undefined,
		logger: { level: config.logLevel },
		timelineData: { chapters, ...( config.timelineEvents ? { events: source.events } : {} ) },
		preview: config.timelinePreview ? source.preview : undefined,
		options: config.restrictSeekForward ? { seekingforward: false } : undefined,
	}
}
