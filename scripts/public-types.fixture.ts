// Consumer-side check run by check-types-public.mjs: resolves '@infyn8/react/video-player' to the built dist/ declarations.
import type { TimelineChapter, TimelineData, TimelineEvent, VideoPlayerProps } from '@infyn8/react/video-player'

const chapters: TimelineChapter[] = [
	{ id: 'intro', title: 'Intro', startTime: 0, endTime: 30 },
	{ id: 'demo', title: 'Demo', startTime: 30, endTime: 90, playable: false, pauseOnEnter: true },
]

const events: TimelineEvent[] = [
	{ id: 'cta', title: 'Sign up', startTime: 45, endTime: 50, data: { href: '/signup' } },
]

const timelineData: TimelineData = { chapters, events }

export const props: Pick<VideoPlayerProps, 'timelineData'> = { timelineData }
