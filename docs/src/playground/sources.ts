import type { TimelineChapter, TimelineEvent, VideoPlayerPreviewOptions } from '@infyn8/react/video-player'

/** Where the sample films are hosted; see the credits file for their licences. */
export const MEDIA_BASE_URL = 'https://media.rohithravishankar.in/v1/video'
export const MEDIA_CREDITS_URL = 'https://media.rohithravishankar.in/v1/LICENSE.txt'

export const HLS_TYPE = 'application/x-mpegURL'

interface SourceTrack {
	src: string
	srcLang: string
	label: string
	default?: boolean
}

/** The attribution a source's licence asks for, shown under the player. */
export interface SourceCredit {
	work: string
	year: number
	holder: string
	license: { name: string, url: string }
}

export interface PlaygroundSource {
	id: string
	label: string
	src: string
	/** Passed as `type`; only needed for an HLS URL without `.m3u8`. */
	type?: string
	poster?: string
	/** Subtitle `<track>` children. */
	tracks: SourceTrack[]
	/** A `<track kind="chapters">` child, while the locked-chapter toggle is off. */
	chaptersSrc?: string
	events: TimelineEvent[]
	/** Passed as `preview` while the timeline-preview toggle is on. */
	preview?: VideoPlayerPreviewOptions
	/** Bundled sources only; their host sends CORS headers, so the tracks load cross-origin. */
	credit?: SourceCredit
}

const timelineEvents: TimelineEvent[] = [
	{
		id: "evt-pop-1",
		title: "Product Feature Tooltip",
		startTime: 60,
		endTime: 60,
		description: "Display overlay linking to documentation",
	},
	{
		id: "evt-analytics-half",
		title: "50% Retention Milestone",
		startTime: 180,
		endTime: 185,
		description: "Track user reaching the midpoint"
	},
	{
		id: "evt-cta-btn",
		title: "Buy Now Overlay Button",
		startTime: 220,
		endTime: 220,
		description: "Injects an interactive button overlay onto the player canvas"
	}
]

/** Passed as `timelineData.chapters` instead of the chapters track while the locked-chapter toggle is on; it locks the second one. */
export const TEST_CHAPTERS: TimelineChapter[] = [
	{ id: 'ch-1', title: 'Introduction', startTime: 0, endTime: 60, pauseOnExit: true },
	{ id: 'ch-2', title: 'Locked: Zustand store', startTime: 60, endTime: 150 },
	{ id: 'ch-3', title: 'Props vs children', startTime: 150, endTime: 190, pauseOnEnter: true, },
	{ id: 'ch-4', title: 'Subtitle selector', startTime: 190, endTime: 250 },
	{ id: 'ch-5', title: 'The rest', startTime: 250, endTime: 653 },
]

const SINTEL = `${MEDIA_BASE_URL}/Sintel`
const ED = `${MEDIA_BASE_URL}/Elephants-Dream`

const sintel = {
	poster: `${SINTEL}/poster.jpg`,
	tracks: [
		{ src: `${SINTEL}/subtitles/en.vtt`, srcLang: 'en', label: 'English', default: true },
		{ src: `${SINTEL}/subtitles/ru.vtt`, srcLang: 'ru', label: 'Russian' },
	],
	chaptersSrc: `${SINTEL}/chapters/chapters.vtt`,
	events: timelineEvents,
	// 10 x 9 tiles of 160 x 68 px, one every 10 s.
	preview: { variant: 'spritesheet', src: `${SINTEL}/preview/spritesheet.jpg`, interval: 10, columns: 10, rows: 9, thumbHeight: 68 },
	credit: {
		work: 'Sintel',
		year: 2010,
		holder: 'Blender Foundation',
		license: { name: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' },
	},
} satisfies Partial<PlaygroundSource>

const elephantsDream = {
	poster: `${ED}/poster.jpg`,
	tracks: [
		{ src: `${ED}/subtitles/en.vtt`, srcLang: 'en', label: 'English', default: true },
		{ src: `${ED}/subtitles/fr.vtt`, srcLang: 'fr', label: 'French' },
		{ src: `${ED}/subtitles/hi.vtt`, srcLang: 'hi', label: 'Hindi' },
	],
	chaptersSrc: `${ED}/chapters/chapters.vtt`,
	events: timelineEvents,
	// 20 x 17 tiles of 160 x 90 px, one every 2 s: the preview defaults, so only the source is needed.
	preview: { variant: 'spritesheet', src: `${ED}/preview/spritesheet.jpg` },
	credit: {
		work: 'Elephants Dream',
		year: 2006,
		holder: 'Blender Foundation / Netherlands Media Art Institute',
		license: { name: 'CC BY 2.5', url: 'https://creativecommons.org/licenses/by/2.5/' },
	},
} satisfies Partial<PlaygroundSource>

export const SINTEL_HLS: PlaygroundSource = { ...sintel, id: 'sintel-hls', label: 'Sintel (HLS)', src: `${SINTEL}/hls/master.m3u8` }

export const SOURCES: readonly PlaygroundSource[] = [
	SINTEL_HLS,
	{ ...sintel, id: 'sintel-mp4', label: 'Sintel (MP4)', src: `${SINTEL}/sintel-720p.mp4` },
	{ ...elephantsDream, id: 'ed-hls', label: 'Elephants Dream (HLS)', src: `${ED}/hls/master.m3u8` },
	{ ...elephantsDream, id: 'ed-mp4', label: 'Elephants Dream (MP4)', src: `${ED}/ed_1024.mp4` },
]

export const DEFAULT_SOURCE_ID = 'ed-mp4'

export function findSource ( id: string ): PlaygroundSource | undefined {
	return SOURCES.find( ( source ) => source.id === id )
}

/** Each bundled work's credit once, in source order. */
export function sourceCredits ( sources: readonly PlaygroundSource[] = SOURCES ): SourceCredit[] {
	const credits = new Map<string, SourceCredit>()
	for ( const { credit } of sources ) if ( credit && !credits.has( credit.work ) ) credits.set( credit.work, credit )
	return [...credits.values()]
}

/** The user's own file or URL: no tracks, chapters, events or credit. */
export function createCustomSource ( src: string, label: string, hls: boolean ): PlaygroundSource {
	return { id: 'custom', label, src, type: hls ? HLS_TYPE : undefined, tracks: [], events: [] }
}
