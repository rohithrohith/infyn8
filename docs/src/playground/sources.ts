import type { TimelineChapter, TimelineEvent, VideoPlayerPreviewOptions } from '@infyn8/react/video-player'

interface SourceTrack {
	src: string
	srcLang: string
	label: string
	default?: boolean
}

export interface PlaygroundSource {
	src: string
	poster: string
	/** Subtitle `<track>` children. */
	tracks: SourceTrack[]
	/** Passed as `timelineData.chapters`; the locked-chapter toggle gives the second one `playable: false`. */
	chapters: TimelineChapter[]
	events: TimelineEvent[]
	/** Passed as `preview` while the timeline-preview toggle is on. */
	preview: VideoPlayerPreviewOptions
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

/** Elephants Dream from the public/ folder, which the host serves under `baseUrl` ('/' in Vite, '/infyn8/' in the docs). */
export function createSource ( baseUrl: string ): PlaygroundSource {
	const ed = `${baseUrl.endsWith( '/' ) ? baseUrl : `${baseUrl}/`}test-files/video/Elephants Dream`

	return {
		src: `${ed}/ed_1024.mp4`,
		poster: `${ed}/poster.jpg`,
		tracks: [
			{ src: `${ed}/subtitles/en.vtt`, srcLang: 'en', label: 'English', default: true },
			{ src: `${ed}/subtitles/fr.vtt`, srcLang: 'fr', label: 'French' },
			{ src: `${ed}/subtitles/hi.vtt`, srcLang: 'hi', label: 'Hindi' },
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
		preview: { variant: 'spritesheet', src: `${ed}/preview/spritesheet.jpg` },
	}
}
