// Consumer-side check run by check-types-public.mjs: resolves '@infyn8/react', '@infyn8/react/video-player', '@infyn8/react/utils' and '@infyn8/react/media' to the built dist/ declarations.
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
	VideoPlayerEventPropName,
	VideoPlayerInstance,
	VideoPlayerOptions,
	VideoPlayerProps,
	VideoPlayerWildcardHandler,
} from '@infyn8/react/video-player'
import { formatTime, parseChaptersVtt, type FormatTimeOptions, type SpritesheetOptions, type VttCue } from '@infyn8/react/utils'
import { captureFrame, MediaToolError, openMedia, type CaptureFrameOptions, type MediaHandle } from '@infyn8/react/media'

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
const defaults: VideoPlayerDefaults = { volume: 0.5 }
export const configProps: Pick<VideoPlayerProps, 'options' | 'defaults'> = { options, defaults }

export const config: ResolvedPlayerConfig = {} as ReturnType<typeof getPlayerConfig>

export const timeUpdateProp: VideoPlayerEventPropName<'timeupdate'> = 'onTimeUpdate'

export const levels: readonly QualityLevel[] = player.state.qualityLevels

player.on( 'captions:change', ( e ) => {
	const track: NormalizedTrackState | null = e.detail.track
	console.log( track?.label )
} )

// /utils types are the same ones the player takes: parsed chapters go into `timelineData`, spritesheet options into `preview`.
const timeOptions: FormatTimeOptions = { pad: true, hours: 'always' }
export const label: string = formatTime( 3723, timeOptions )
export const vttChapters: TimelineChapter[] = parseChaptersVtt( 'WEBVTT' )
export const cue: VttCue = { startTime: 0, endTime: 1, text: 'Hi' }
const spritesheet: SpritesheetOptions = { variant: 'spritesheet', src: 'sheet.jpg' }
export const previewProps: Pick<VideoPlayerProps, 'preview'> = { preview: spritesheet }

// /media: a handle from openMedia goes into the capture functions; failures are MediaToolErrors with a code.
export async function poster ( file: File, options: CaptureFrameOptions ): Promise<Blob | string> {
	const media: MediaHandle = await openMedia( file, { crossOrigin: 'anonymous' } )
	try {
		return await captureFrame( media, media.duration / 2, options )
	} catch ( error ) {
		if ( error instanceof MediaToolError ) return error.code
		throw error
	} finally {
		media.dispose()
	}
}
