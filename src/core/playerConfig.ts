import type { VideoPlayerClasses, VideoPlayerClassOverrides } from '../types/video-player/defaults.types'
import type { VideoPlayerOptions, VideoPlayerEditOptions, VideoPlayerDefaults } from '../types/video-player/player.types'
import { DEFAULT_LAYOUT, layerLayouts, type VideoPlayerLayout } from '../video-player/layout'
import type { KeyboardOptions } from '../video-player/keyboard/types'
import type { VideoPlayerTheme } from '../video-player/theme'
import type { VideoPlayerIcons } from '../constants/icons'
import { DEFAULT_STRINGS, mergeStrings, type VideoPlayerStrings } from '../video-player/strings'
import { layerComponents, type VideoPlayerComponents } from '../video-player/components'
import { DEFAULT_VIDEO_PLAYER_CLASSES } from '../constants/defaults'
import { mergeClasses } from '../utilities/mergers'
import { mergeKeyboardLayers } from '../video-player/keyboard/resolve'
import type { TimelinePreviewProps } from '../components/video-player/timeline/TimelinePreviewContainer'

export interface ResolvedPlayerConfig {
	classes: VideoPlayerClasses
	/** Only the configured tokens; the rest come from the stylesheet. */
	theme: Partial<VideoPlayerTheme>
	/** Only the configured icons; each player builds the rest with its own icon class. */
	icons: Partial<VideoPlayerIcons>
	strings: VideoPlayerStrings
	/** Only the configured components; each falls back to its own default. */
	components: Partial<VideoPlayerComponents>
	options: VideoPlayerOptions
	editOptions: VideoPlayerEditOptions
	defaults: VideoPlayerDefaults
	playbackRateOptions: number[]
	seekStep: number
	/** The configured keyboard layer, unresolved: each player resolves it with its own logger. */
	keyboard: KeyboardOptions
	behaviorFlags: Record<string, boolean>
	layout: VideoPlayerLayout
	controlsHideDelay: number
	cast: boolean
	preview: TimelinePreviewProps | null
}

export interface PlayerConfig {
	/** Extra classes for every player, added to the defaults. Repeated calls replace per key. */
	classes?: VideoPlayerClassOverrides
	/** Theme tokens for every player. Repeated calls merge per token. */
	theme?: Partial<VideoPlayerTheme>
	/** Replacement icons for every player, by name. Repeated calls merge per icon. */
	icons?: Partial<VideoPlayerIcons>
	/** Replacement text for every player, by key; e.g. a translation. Repeated calls merge per key. */
	strings?: Partial<VideoPlayerStrings>
	/** Replacement internal components for every player, by name. Repeated calls merge per component. */
	components?: Partial<VideoPlayerComponents>
	options?: VideoPlayerOptions
	editOptions?: VideoPlayerEditOptions
	defaults?: VideoPlayerDefaults
	playbackRateOptions?: number[]
	// Reserved for build-plan feature 4 (+x/-x seek buttons) - not consumed yet.
	seekStep?: number
	/** Keyboard shortcuts for every player. Repeated calls merge per action. `false` disables them. */
	keyboard?: boolean | KeyboardOptions
	behaviorFlags?: Record<string, boolean>
	/** Which controls render where, for every player. Repeated calls layer the way the prop layers over them. */
	layout?: VideoPlayerLayout
	/** Ms of inactivity before the controls hide. Default 5000; `0` never hides them. */
	controlsHideDelay?: number
	/** Shows the Cast button and loads Google's Cast sender SDK. Off by default. */
	cast?: boolean
	/** Timeline hover thumbnails for every player. Repeated calls replace it; the `preview` prop layers over it per field. */
	preview?: TimelinePreviewProps
}

const BUILT_IN_OPTIONS: VideoPlayerOptions = {
	volume: true,
	seeking: true,
	seekingforward: true,
	seekPlus10: true,
	seekMinus10: true,
	forward: true,
	backward: true,
}

const BUILT_IN_EDIT_OPTIONS: VideoPlayerEditOptions = {
	canScrubTimelineEvents: false,
	canDeleteTimelineEvents: false,
	canAddTimelineEvents: false,
}

const BUILT_IN_DEFAULTS: VideoPlayerDefaults = {
	start: 0,
	volume: 1,
}

const BUILT_IN_PLAYBACK_RATE_OPTIONS = [0.5, 0.75, 1, 1.5, 2]

const BUILT_IN_SEEK_STEP = 10

const BUILT_IN_CONTROLS_HIDE_DELAY = 5000

let configuredPlayerConfig: PlayerConfig = {}
// Cached so every reader (and useSyncExternalStore) sees the same object until the next configurePlayer().
let resolvedPlayerConfig: ResolvedPlayerConfig | null = null
const configListeners = new Set<() => void>()

// A later configurePlayer() call replaces the classes it names, key by key; it doesn't add to them.
function layerClassOverrides (
	a: VideoPlayerClassOverrides = {},
	b: VideoPlayerClassOverrides = {}
): VideoPlayerClassOverrides {
	const merged: Record<string, unknown> = { ...a }
	for ( const key of Object.keys( b ) ) {
		const aVal = ( a as Record<string, unknown> )[key]
		const bVal = ( b as Record<string, unknown> )[key]
		merged[key] = ( aVal && typeof aVal === 'object' && bVal && typeof bVal === 'object' )
			? { ...aVal, ...bVal }
			: bVal
	}
	return merged as VideoPlayerClassOverrides
}

export function configurePlayer ( config: PlayerConfig ): void {
	configuredPlayerConfig = {
		...configuredPlayerConfig,
		...config,
		classes: layerClassOverrides( configuredPlayerConfig.classes, config.classes ),
		theme: { ...configuredPlayerConfig.theme, ...config.theme },
		icons: { ...configuredPlayerConfig.icons, ...config.icons },
		strings: { ...configuredPlayerConfig.strings, ...config.strings },
		components: layerComponents( configuredPlayerConfig.components, config.components ),
		options: { ...configuredPlayerConfig.options, ...config.options },
		editOptions: { ...configuredPlayerConfig.editOptions, ...config.editOptions },
		defaults: { ...configuredPlayerConfig.defaults, ...config.defaults },
		keyboard: mergeKeyboardLayers( configuredPlayerConfig.keyboard, config.keyboard ),
		behaviorFlags: { ...configuredPlayerConfig.behaviorFlags, ...config.behaviorFlags },
		layout: layerLayouts( configuredPlayerConfig.layout, config.layout ),
	}
	resolvedPlayerConfig = null
	configListeners.forEach( ( listener ) => listener() )
}

/** Calls `listener` after every configurePlayer(); mounted players use it to apply config changes live. */
export function subscribePlayerConfig ( listener: () => void ): () => void {
	configListeners.add( listener )
	return () => {
		configListeners.delete( listener )
	}
}

export function getPlayerConfig (): ResolvedPlayerConfig {
	resolvedPlayerConfig ??= resolvePlayerConfig()
	return resolvedPlayerConfig
}

function resolvePlayerConfig (): ResolvedPlayerConfig {
	return {
		classes: mergeClasses( DEFAULT_VIDEO_PLAYER_CLASSES, configuredPlayerConfig.classes ),
		theme: configuredPlayerConfig.theme ?? {},
		icons: configuredPlayerConfig.icons ?? {},
		strings: mergeStrings( DEFAULT_STRINGS, configuredPlayerConfig.strings ),
		components: configuredPlayerConfig.components ?? {},
		options: { ...BUILT_IN_OPTIONS, ...configuredPlayerConfig.options },
		editOptions: { ...BUILT_IN_EDIT_OPTIONS, ...configuredPlayerConfig.editOptions },
		defaults: { ...BUILT_IN_DEFAULTS, ...configuredPlayerConfig.defaults },
		playbackRateOptions: configuredPlayerConfig.playbackRateOptions ?? BUILT_IN_PLAYBACK_RATE_OPTIONS,
		seekStep: configuredPlayerConfig.seekStep ?? BUILT_IN_SEEK_STEP,
		keyboard: mergeKeyboardLayers( undefined, configuredPlayerConfig.keyboard ),
		behaviorFlags: configuredPlayerConfig.behaviorFlags ?? {},
		layout: layerLayouts( DEFAULT_LAYOUT, configuredPlayerConfig.layout ),
		controlsHideDelay: configuredPlayerConfig.controlsHideDelay ?? BUILT_IN_CONTROLS_HIDE_DELAY,
		cast: configuredPlayerConfig.cast ?? false,
		preview: configuredPlayerConfig.preview ?? null,
	}
}
