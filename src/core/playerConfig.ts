import type { VideoPlayerClasses } from '../types/video-player/defaults.types'
import type { VideoPlayerControllerOptions, VideoPlayerEditOptions, VideoPlayerDefaults, KeyBindingsMap } from '../types/video-player/player.types'
import type { ControlId } from '../types/video-player/components.types'
import { DEFAULT_VIDEO_PLAYER_CLASSES } from '../constants/defaults'
import { mergeVideoPlayerCssClasses } from '../utilities/mergers'
import { resolveKeyBindings } from '../utilities/keyBindings'

export interface ResolvedPlayerConfig {
	classes: VideoPlayerClasses
	controllerOptions: VideoPlayerControllerOptions
	editOptions: VideoPlayerEditOptions
	defaults: VideoPlayerDefaults
	playbackRateOptions: number[]
	seekStep: number
	keyBindings: KeyBindingsMap
	behaviorFlags: Record<string, boolean>
	controlPriority: Partial<Record<ControlId, number>>
}

export interface PlayerConfig {
	classes?: Partial<VideoPlayerClasses>
	controllerOptions?: VideoPlayerControllerOptions
	editOptions?: VideoPlayerEditOptions
	defaults?: VideoPlayerDefaults
	playbackRateOptions?: number[]
	// Reserved for build-plan feature 4 (+x/-x seek buttons) - not consumed yet.
	seekStep?: number
	keyBindings?: Partial<KeyBindingsMap>
	behaviorFlags?: Record<string, boolean>
	/** Which controls collapse first in the right/left control groups. Lower collapses first. */
	controlPriority?: Partial<Record<ControlId, number>>
}

const BUILT_IN_CONTROLLER_OPTIONS: VideoPlayerControllerOptions = {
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

let configuredPlayerConfig: PlayerConfig = {}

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
		controllerOptions: { ...configuredPlayerConfig.controllerOptions, ...config.controllerOptions },
		editOptions: { ...configuredPlayerConfig.editOptions, ...config.editOptions },
		defaults: { ...configuredPlayerConfig.defaults, ...config.defaults },
		keyBindings: { ...configuredPlayerConfig.keyBindings, ...config.keyBindings },
		behaviorFlags: { ...configuredPlayerConfig.behaviorFlags, ...config.behaviorFlags },
		controlPriority: { ...configuredPlayerConfig.controlPriority, ...config.controlPriority },
	}
}

export function getPlayerConfig (): ResolvedPlayerConfig {
	return {
		classes: mergeVideoPlayerCssClasses( configuredPlayerConfig.classes, DEFAULT_VIDEO_PLAYER_CLASSES ),
		controllerOptions: { ...BUILT_IN_CONTROLLER_OPTIONS, ...configuredPlayerConfig.controllerOptions },
		editOptions: { ...BUILT_IN_EDIT_OPTIONS, ...configuredPlayerConfig.editOptions },
		defaults: { ...BUILT_IN_DEFAULTS, ...configuredPlayerConfig.defaults },
		playbackRateOptions: configuredPlayerConfig.playbackRateOptions ?? BUILT_IN_PLAYBACK_RATE_OPTIONS,
		seekStep: configuredPlayerConfig.seekStep ?? BUILT_IN_SEEK_STEP,
		keyBindings: resolveKeyBindings( configuredPlayerConfig.keyBindings ).keyBindings,
		behaviorFlags: configuredPlayerConfig.behaviorFlags ?? {},
		controlPriority: configuredPlayerConfig.controlPriority ?? {},
	}
}
