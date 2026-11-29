import type { VideoPlayerClasses } from '../types/video-player/defaults.types'
import type { VideoPlayerOptions, VideoPlayerEditOptions, VideoPlayerDefaults } from '../types/video-player/player.types'
import type { ControlPosition, RightControlId } from '../types/video-player/components.types'
import type { KeyboardOptions } from '../video-player/keyboard/types'
import { DEFAULT_VIDEO_PLAYER_CLASSES } from '../constants/defaults'
import { mergeVideoPlayerCssClasses } from '../utilities/mergers'
import { mergeKeyboardLayers } from '../video-player/keyboard/resolve'

export interface ResolvedPlayerConfig {
	classes: VideoPlayerClasses
	options: VideoPlayerOptions
	editOptions: VideoPlayerEditOptions
	defaults: VideoPlayerDefaults
	playbackRateOptions: number[]
	seekStep: number
	/** The configured keyboard layer, unresolved: each player resolves it with its own logger. */
	keyboard: KeyboardOptions
	behaviorFlags: Record<string, boolean>
	controlPositions: Record<RightControlId, ControlPosition>
	narrowBreakpoint: number
	controlsHideDelay: number
	cast: boolean
}

export interface PlayerConfig {
	classes?: Partial<VideoPlayerClasses>
	options?: VideoPlayerOptions
	editOptions?: VideoPlayerEditOptions
	defaults?: VideoPlayerDefaults
	playbackRateOptions?: number[]
	// Reserved for build-plan feature 4 (+x/-x seek buttons) - not consumed yet.
	seekStep?: number
	/** Keyboard shortcuts for every player. Repeated calls merge per action. `false` disables them. */
	keyboard?: boolean | KeyboardOptions
	behaviorFlags?: Record<string, boolean>
	/** Right-group controls marked 'top' move to the top-right row while the player is narrow. */
	controlPositions?: Partial<Record<RightControlId, ControlPosition>>
	/** Player width in px below which 'top' controls move to the top-right row. */
	narrowBreakpoint?: number
	/** Ms of inactivity before the controls hide. Default 5000; `0` never hides them. */
	controlsHideDelay?: number
	/** Shows the Cast button and loads Google's Cast sender SDK. Off by default. */
	cast?: boolean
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

const BUILT_IN_CONTROL_POSITIONS: Record<RightControlId, ControlPosition> = {
	captions: 'bottom',
	pip: 'top',
	playbackRate: 'top',
	cast: 'top',
	settings: 'bottom',
	fullscreen: 'bottom',
}

const BUILT_IN_NARROW_BREAKPOINT = 600

const BUILT_IN_CONTROLS_HIDE_DELAY = 5000

let configuredPlayerConfig: PlayerConfig = {}
// Cached so every reader (and useSyncExternalStore) sees the same object until the next configurePlayer().
let resolvedPlayerConfig: ResolvedPlayerConfig | null = null
const configListeners = new Set<() => void>()

function mergePartialClasses (
	a: Partial<VideoPlayerClasses> = {},
	b: Partial<VideoPlayerClasses> = {}
): Partial<VideoPlayerClasses> {
	const merged: Record<string, unknown> = { ...a }
	for ( const key of Object.keys( b ) ) {
		const aVal = ( a as Record<string, unknown> )[key]
		const bVal = ( b as Record<string, unknown> )[key]
		merged[key] = ( aVal && typeof aVal === 'object' && bVal && typeof bVal === 'object' )
			? { ...aVal, ...bVal }
			: bVal
	}
	return merged as Partial<VideoPlayerClasses>
}

export function configurePlayer ( config: PlayerConfig ): void {
	configuredPlayerConfig = {
		...configuredPlayerConfig,
		...config,
		classes: mergePartialClasses( configuredPlayerConfig.classes, config.classes ),
		options: { ...configuredPlayerConfig.options, ...config.options },
		editOptions: { ...configuredPlayerConfig.editOptions, ...config.editOptions },
		defaults: { ...configuredPlayerConfig.defaults, ...config.defaults },
		keyboard: mergeKeyboardLayers( configuredPlayerConfig.keyboard, config.keyboard ),
		behaviorFlags: { ...configuredPlayerConfig.behaviorFlags, ...config.behaviorFlags },
		controlPositions: { ...configuredPlayerConfig.controlPositions, ...config.controlPositions },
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
		classes: mergeVideoPlayerCssClasses( configuredPlayerConfig.classes, DEFAULT_VIDEO_PLAYER_CLASSES ),
		options: { ...BUILT_IN_OPTIONS, ...configuredPlayerConfig.options },
		editOptions: { ...BUILT_IN_EDIT_OPTIONS, ...configuredPlayerConfig.editOptions },
		defaults: { ...BUILT_IN_DEFAULTS, ...configuredPlayerConfig.defaults },
		playbackRateOptions: configuredPlayerConfig.playbackRateOptions ?? BUILT_IN_PLAYBACK_RATE_OPTIONS,
		seekStep: configuredPlayerConfig.seekStep ?? BUILT_IN_SEEK_STEP,
		keyboard: mergeKeyboardLayers( undefined, configuredPlayerConfig.keyboard ),
		behaviorFlags: configuredPlayerConfig.behaviorFlags ?? {},
		controlPositions: { ...BUILT_IN_CONTROL_POSITIONS, ...configuredPlayerConfig.controlPositions },
		narrowBreakpoint: configuredPlayerConfig.narrowBreakpoint ?? BUILT_IN_NARROW_BREAKPOINT,
		controlsHideDelay: configuredPlayerConfig.controlsHideDelay ?? BUILT_IN_CONTROLS_HIDE_DELAY,
		cast: configuredPlayerConfig.cast ?? false,
	}
}
