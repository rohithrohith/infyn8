import type { LogLevel } from '../shared/logger'
import type { KeyboardOptions, VideoPlayerProps } from '../video-player'
import { HINDI_STRINGS } from './hindiStrings'
import { LAYOUT_PRESETS, QA_COMPONENTS, type LayoutPreset } from './overrides'
import { findPreset } from './sources'
import type { PlaygroundTheme } from './theme'

export type KeyboardMode = 'focus' | 'hover' | 'global' | 'off'

export type InspectorGroup = 'source' | 'timeline' | 'appearance' | 'behaviour' | 'debug'

export type DevTab = 'events' | 'state'

export interface PlaygroundConfig {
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
	theme: PlaygroundTheme
	openGroups: InspectorGroup[]
	devTab: DevTab
}

export const DEFAULT_CONFIG: PlaygroundConfig = {
	source: 'mp4',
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
	theme: 'system',
	openGroups: ['source'],
	devTab: 'events',
}


const STORAGE_KEY = 'infyn8-qa-playground'

// Kept per browser, so a reload on the phone keeps the setup under test.
export function loadConfig (): PlaygroundConfig {
	try {
		const saved: unknown = JSON.parse( localStorage.getItem( STORAGE_KEY ) ?? 'null' )
		return typeof saved === 'object' && saved !== null ? { ...DEFAULT_CONFIG, ...saved } : DEFAULT_CONFIG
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
export function toPlayerProps ( config: PlaygroundConfig ): Omit<VideoPlayerProps, 'ref' | 'children'> {
	const preset = findPreset( config.source )
	const lockedChapters = config.lockedChapter && preset.chapters
		? preset.chapters.map( ( chapter, index ) => index === 1 ? { ...chapter, playable: false, className: 'pg-locked-chapter' } : chapter )
		: undefined

	return {
		src: preset.src,
		controls: config.controls,
		keyboard: KEYBOARD[config.keyboard],
		cast: config.cast,
		controlsHideDelay: config.controlsHideDelay,
		theme: config.accent ? { accent: config.accent } : undefined,
		strings: config.hindi ? HINDI_STRINGS : undefined,
		layout: LAYOUT_PRESETS[config.layout],
		components: config.customComponents ? QA_COMPONENTS : undefined,
		logger: { level: config.logLevel },
		timelineData: { chapters: lockedChapters ? lockedChapters : preset.chapters, ...( config.timelineEvents ? { events: preset.events } : {} ) },
		preview: config.timelinePreview ? preset.preview : undefined,
		options: config.restrictSeekForward ? { seekingforward: false } : undefined,
	}
}
