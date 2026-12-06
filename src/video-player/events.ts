import type { AnyPlayerEvent, CustomPlayerEvent, WildcardHandler } from '../shared/events/emitter'
import type { EventHandler, EventPropName, PlayerEvent } from '../shared/events/types'
import type { VideoPlayerInstance } from './instance'
import type { KeyboardAction } from './keyboard/defaults'
import type {
	NormalizedTrackState,
	QualityLevel,
	TimelineChapter,
	TimelineEvent,
	TranscriptCue,
} from '../types/video-player/player.types'

/** Where a seek was requested from. */
export type SeekSource = 'timeline' | 'keyboard' | 'button' | 'api'

/**
 * Every event the video player fires, mapped to its `detail` payload. `void` means the event has no payload.
 * Times and durations are in seconds.
 *
 * Add your own events through declaration merging. Name custom events `'scope:action'` so they get a
 * readable prop name: `'ad:start'` → `onAdStart`.
 *
 * ```ts
 * declare module '@infyn8/react/video-player' {
 *   interface VideoPlayerEventMap {
 *     'ad:start': { adId: string }
 *   }
 * }
 * ```
 */
export interface VideoPlayerEventMap {
	// Native-backed
	'loadedmetadata': { duration: number }
	'canplay': void
	'play': void
	'playing': void
	'pause': void
	'waiting': void
	'ended': void
	'seeking': { time: number }
	'seeked': { time: number }
	'timeupdate': { time: number, duration: number }
	'durationchange': { duration: number }
	'progress': { bufferedEnd: number }
	'volumechange': { volume: number, muted: boolean }
	'ratechange': { rate: number }
	'error': { code: number | string, message: string, fatal: boolean, source: 'media' | 'hls' }

	// Player-level
	'ready': void
	/** `index` and `previousIndex` are `-1` when outside any chapter. */
	'chapter:change': { index: number, previousIndex: number, chapter: TimelineChapter | null }
	/** The active transcript cue; `index` is `-1` when no cue is active. */
	'cue:change': { index: number, cue: TranscriptCue | null }
	'captions:change': { enabled: boolean, track: NormalizedTrackState | null }
	'quality:levels': { levels: QualityLevel[] }
	'quality:change': { level: number | 'auto' }
	'fullscreen:change': { active: boolean }
	'pip:change': { active: boolean }
	'timeline:event': { event: TimelineEvent }
	'timeline:events-change': { events: TimelineEvent[] }

	// Cancelable
	'before:play': void
	'before:pause': void
	/** `to` is where the seek will land after the player's seeking policies; `requestedTo` is where it was asked to go. */
	'before:seek': { from: number, to: number, requestedTo: number, source: SeekSource }
	'before:ratechange': { from: number, to: number }
	'before:fullscreen': { enter: boolean }
	'before:pip': { enter: boolean }
	/** `action` is a built-in action or the name of a custom one; `binding` is the matched binding as written. */
	'before:shortcut': { action: KeyboardAction | ( string & {} ), binding: string }
}

/** An event fired by the video player. */
export type VideoPlayerEvent<K extends keyof VideoPlayerEventMap> = PlayerEvent<VideoPlayerEventMap, K, VideoPlayerInstance>

/** A listener for video player event `K`. */
export type VideoPlayerEventHandler<K extends keyof VideoPlayerEventMap> = EventHandler<VideoPlayerEventMap, K, VideoPlayerInstance>

/** Any event the video player can fire, declared or custom: what a `'*'` listener receives. */
export type VideoPlayerAnyEvent = AnyPlayerEvent<VideoPlayerEventMap, VideoPlayerInstance>

/** A `'*'` listener: receives every event, after that event's specific listeners. */
export type VideoPlayerWildcardHandler = WildcardHandler<VideoPlayerEventMap, VideoPlayerInstance>

/** An event whose name is not in {@link VideoPlayerEventMap}; its `detail` is `unknown`. */
export type VideoPlayerCustomEvent = CustomPlayerEvent<VideoPlayerInstance>

/**
 * Prop names for events whose generic conversion would not match React's casing (`onTimeupdate` → `onTimeUpdate`).
 * The source of truth for both {@link VideoPlayerEventPropName} and {@link eventNameToPropName}.
 */
export const EVENT_PROP_NAME_OVERRIDES = {
	loadedmetadata: 'onLoadedMetadata',
	canplay: 'onCanPlay',
	timeupdate: 'onTimeUpdate',
	durationchange: 'onDurationChange',
	volumechange: 'onVolumeChange',
	ratechange: 'onRateChange',
	'before:ratechange': 'onBeforeRateChange',
} as const satisfies { [K in keyof VideoPlayerEventMap]?: `on${string}` }

type EventPropNameOverrides = typeof EVENT_PROP_NAME_OVERRIDES

/** The handler prop name for event `K`: its override if it has one, otherwise the generic `:`/`-` conversion. */
export type VideoPlayerEventPropName<K extends string> =
	K extends keyof EventPropNameOverrides ? EventPropNameOverrides[K] : EventPropName<K>

/** Maps each video player event name to its handler prop name, e.g. `'chapter:change'` → `'onChapterChange'`. */
export type VideoPlayerEventPropNames = {
	[K in keyof VideoPlayerEventMap & string]: VideoPlayerEventPropName<K>
}

const hasOverride = ( name: string ): name is keyof EventPropNameOverrides => Object.hasOwn( EVENT_PROP_NAME_OVERRIDES, name )

/** The optional handler prop for every event, e.g. `onChapterChange?: (e: VideoPlayerEvent<'chapter:change'>) => void`. */
export type VideoPlayerEventHandlerProps = {
	[K in keyof VideoPlayerEventMap & string as VideoPlayerEventPropName<K>]?: VideoPlayerEventHandler<K>
}

/** Runtime counterpart of {@link VideoPlayerEventPropName}; the two follow the same rules. */
export function eventNameToPropName<K extends string> ( name: K ): VideoPlayerEventPropName<K> {
	if ( hasOverride( name ) ) return EVENT_PROP_NAME_OVERRIDES[name] as VideoPlayerEventPropName<K>

	const pascal = name
		.split( /[:-]/ )
		.map( ( word ) => word.charAt( 0 ).toUpperCase() + word.slice( 1 ) )
		.join( '' )

	return `on${pascal}` as VideoPlayerEventPropName<K>
}

/** Every declared event name, for runtime code that needs the list `VideoPlayerEventMap` only describes in types. */
export const VIDEO_PLAYER_EVENT_NAMES = [
	'loadedmetadata',
	'canplay',
	'play',
	'playing',
	'pause',
	'waiting',
	'ended',
	'seeking',
	'seeked',
	'timeupdate',
	'durationchange',
	'progress',
	'volumechange',
	'ratechange',
	'error',
	'ready',
	'chapter:change',
	'cue:change',
	'captions:change',
	'quality:levels',
	'quality:change',
	'fullscreen:change',
	'pip:change',
	'timeline:event',
	'timeline:events-change',
	'before:play',
	'before:pause',
	'before:seek',
	'before:ratechange',
	'before:fullscreen',
	'before:pip',
	'before:shortcut',
] as const satisfies readonly ( keyof VideoPlayerEventMap )[]
