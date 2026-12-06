// Consumer-side check run by check-types-public.mjs: resolves '@infyn8/react' and '@infyn8/react/video-player' to the built dist/ declarations.
import type { getPlayerConfig, ResolvedPlayerConfig } from '@infyn8/react'
import type {
	ControllerOptionValue,
	Dispose,
	ListenerOptions,
	NormalizedTrackState,
	QualityLevel,
	TimelineChapter,
	TimelineData,
	TimelineEvent,
	VideoPlayerAnyEvent,
	VideoPlayerCustomEvent,
	VideoPlayerDefaults,
	VideoPlayerEditOptions,
	VideoPlayerEventPropName,
	VideoPlayerInstance,
	VideoPlayerOptions,
	VideoPlayerProps,
	VideoPlayerWildcardHandler,
} from '@infyn8/react/video-player'

const chapters: TimelineChapter[] = [
	{ id: 'intro', title: 'Intro', startTime: 0, endTime: 30 },
	{ id: 'demo', title: 'Demo', startTime: 30, endTime: 90, playable: false, pauseOnEnter: true },
]

const events: TimelineEvent[] = [
	{ id: 'cta', title: 'Sign up', startTime: 45, endTime: 50, data: { href: '/signup' } },
]

const timelineData: TimelineData = { chapters, events }

export const props: Pick<VideoPlayerProps, 'timelineData'> = { timelineData }

// The types in the signatures of public APIs can be named: a helper wrapping `player.on`, prop and config values, state.
declare const player: VideoPlayerInstance

export function listen ( opts: ListenerOptions ): Dispose[] {
	const onAny: VideoPlayerWildcardHandler = ( e: VideoPlayerAnyEvent ) => console.log( e.type )
	const onCustom = ( e: VideoPlayerCustomEvent ) => console.log( e.detail )
	return [player.on( '*', onAny, opts ), player.on( 'my:event', onCustom, opts )]
}

const seeking: ControllerOptionValue = 'disabled'
const options: VideoPlayerOptions = { seeking }
const editOptions: VideoPlayerEditOptions = { canAddTimelineEvents: true }
const defaults: VideoPlayerDefaults = { volume: 0.5 }
export const configProps: Pick<VideoPlayerProps, 'options' | 'editOptions' | 'defaults'> = { options, editOptions, defaults }

export const config: ResolvedPlayerConfig = {} as ReturnType<typeof getPlayerConfig>

export const timeUpdateProp: VideoPlayerEventPropName<'timeupdate'> = 'onTimeUpdate'

export const levels: readonly QualityLevel[] = player.state.qualityLevels

player.on( 'captions:change', ( e ) => {
	const track: NormalizedTrackState | null = e.detail.track
	console.log( track?.label )
} )
