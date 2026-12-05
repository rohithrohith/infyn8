import type { TimelineChapter, TimelineEvent } from '../types/video-player/player.types'
import type { VideoPlayerPreviewOptions } from '../video-player'

const ED = '/test-files/video/Elephants Dream'

export interface SourceTrack {
	kind: 'subtitles' | 'chapters'
	src: string
	srcLang: string
	label: string
	default?: boolean
}

export interface SourcePreset {
	id: string
	label: string
	src: string
	/** `<track>` children. The chapters track is dropped while the locked-chapter toggle is on. */
	tracks?: SourceTrack[]
	/** Passed as `timelineData.chapters` while the locked-chapter toggle is on; the second chapter gets `playable: false`. */
	chapters?: TimelineChapter[]
	events?: TimelineEvent[]
	/** Passed as `preview` while the timeline-preview toggle is on. */
	preview?: VideoPlayerPreviewOptions
	note?: string
}



const timelineEvents = [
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
] as TimelineEvent[]

export const SOURCE_PRESETS: readonly SourcePreset[] = [
	{
		id: 'mp4',
		label: 'MP4 + captions + chapters VTT',
		src: `${ED}/ed_1024.mp4`,
		tracks: [
			{ kind: 'subtitles', src: `${ED}/subtitles/en.vtt`, srcLang: 'en', label: 'English', default: true },
			{ kind: 'subtitles', src: `${ED}/subtitles/fr.vtt`, srcLang: 'fr', label: 'French' },
			{ kind: 'subtitles', src: `${ED}/subtitles/hi.vtt`, srcLang: 'hi', label: 'Hindi' },
		],
		chapters: [
			{ id: 'ch-1', title: 'Introduction', startTime: 0, endTime: 60, pauseOnExit: true },
			{ id: 'ch-2', title: 'Locked: Zustand store', startTime: 60, endTime: 150 },
			{ id: 'ch-3', title: 'Props vs children', startTime: 150, endTime: 190, pauseOnEnter: true, },
			{ id: 'ch-4', title: 'Subtitle selector', startTime: 190, endTime: 250 },
			{ id: 'ch-5', title: 'The rest', startTime: 250, endTime: 653 },
		],
		events: timelineEvents,
		// 20 x 17 tiles of 160 x 90 px, one every 2 s: the preview defaults, so only the source is needed.
		preview: { variant: 'spritesheet', src: `${ED}/preview/spritesheet.jpg` },
	},
	{
		id: 'hls',
		label: 'HLS multi-quality (Mux)',
		src: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
		chapters: [
			{ id: 'h-1', title: 'Opening', startTime: 0, endTime: 60 },
			{ id: 'h-2', title: 'Locked middle', startTime: 60, endTime: 180 },
			{ id: 'h-3', title: 'Ending', startTime: 180, endTime: 596 },
		],
	},
	{
		id: 'live',
		label: 'Live HLS (Akamai test stream)',
		src: 'https://cph-p2p-msl.akamaized.net/hls/live/2000341/test/master.m3u8',
		note: 'Public test stream; it may be offline.',
	},
	{
		id: 'broken',
		label: 'Broken URL (error)',
		src: '/test-files/video/does-not-exist.mp4',
	},
	{
		id: 'short',
		label: 'Very short clip (4 s)',
		src: '/test-files/video/short/ed_4s.mp4',
	},
]

export const findPreset = ( id: string ): SourcePreset => SOURCE_PRESETS.find( ( preset ) => preset.id === id ) ?? SOURCE_PRESETS[0]
