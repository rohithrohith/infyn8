// Type-level tests, checked by `npm run typecheck`; excluded from the package build.
import type { ComponentPropsWithoutRef } from 'react'
import type { VideoPlayerProps } from '../types/video-player/player.types'
import {
	eventNameToPropName,
	VIDEO_PLAYER_EVENT_NAMES,
	type VideoPlayerEvent,
	type VideoPlayerEventMap,
	type VideoPlayerEventPropNames,
} from './events'

type Equal<A, B> = ( <T>() => T extends A ? 1 : 2 ) extends ( <T>() => T extends B ? 1 : 2 ) ? true : false
type Expect<T extends true> = T

// Every event in the map, with the prop name it must produce. Adding an event without listing it here fails the check.
const EXPECTED = {
	'loadedmetadata': 'onLoadedMetadata',
	'canplay': 'onCanPlay',
	'play': 'onPlay',
	'playing': 'onPlaying',
	'pause': 'onPause',
	'waiting': 'onWaiting',
	'ended': 'onEnded',
	'seeking': 'onSeeking',
	'seeked': 'onSeeked',
	'timeupdate': 'onTimeUpdate',
	'durationchange': 'onDurationChange',
	'progress': 'onProgress',
	'volumechange': 'onVolumeChange',
	'ratechange': 'onRateChange',
	'error': 'onError',
	'ready': 'onReady',
	'chapter:change': 'onChapterChange',
	'cue:change': 'onCueChange',
	'captions:change': 'onCaptionsChange',
	'quality:levels': 'onQualityLevels',
	'quality:change': 'onQualityChange',
	'fullscreen:change': 'onFullscreenChange',
	'pip:change': 'onPipChange',
	'timeline:event': 'onTimelineEvent',
	'timeline:events-change': 'onTimelineEventsChange',
	'before:play': 'onBeforePlay',
	'before:pause': 'onBeforePause',
	'before:seek': 'onBeforeSeek',
	'before:ratechange': 'onBeforeRateChange',
	'before:fullscreen': 'onBeforeFullscreen',
	'before:pip': 'onBeforePip',
	'before:shortcut': 'onBeforeShortcut',
} as const

type Expected = { -readonly [K in keyof typeof EXPECTED]: typeof EXPECTED[K] }

export type MapsEveryEvent = Expect<Equal<keyof Expected, keyof VideoPlayerEventMap>>
export type PropNamesMatch = Expect<Equal<VideoPlayerEventPropNames, Expected>>

type RuntimePropNames = { [K in keyof VideoPlayerEventMap & string]: ReturnType<typeof eventNameToPropName<K>> }
export type RuntimeReturnTypesMatch = Expect<Equal<RuntimePropNames, Expected>>

// Custom events follow the generic rule.
export type CustomEvent = Expect<Equal<ReturnType<typeof eventNameToPropName<'ad:start'>>, 'onAdStart'>>

// Exported so a runtime test can assert `eventNameToPropName(key) === EXPECTED[key]` once a test runner is configured.
export { EXPECTED as EXPECTED_EVENT_PROP_NAMES }

// The runtime event list names every declared event, so no handler prop is missed when stripping props off <video>.
export type ListsEveryEvent = Expect<Equal<typeof VIDEO_PLAYER_EVENT_NAMES[number], keyof VideoPlayerEventMap>>

// A handler prop replaces the inherited <video> prop of the same name instead of intersecting with it.
type NativeEventPropName = VideoPlayerEventPropNames[Extract<keyof VideoPlayerEventMap, keyof HTMLMediaElementEventMap>]
export type NativePropsShadowVideo = Expect<Equal<Extract<NativeEventPropName, keyof ComponentPropsWithoutRef<'video'>>, NativeEventPropName>>
export type TimeUpdatePropIsPlayerEvent = Expect<Equal<Parameters<NonNullable<VideoPlayerProps['onTimeUpdate']>>[0], VideoPlayerEvent<'timeupdate'>>>
