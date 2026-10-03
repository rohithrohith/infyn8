import { VideoPlayer } from './core/video-player/VideoPlayer'
import { TimelineData, TimelineEvent, TrackProps, VideoPlayerComponentsLayout } from './types/video-player/player.types'

// Every region/slot flagged on, as a switchboard for manually checking 12b-12e: once a region is
// wired to read `layout`, flipping its `enabled` to false here is the check for that region.
const layout: VideoPlayerComponentsLayout = {
	controlsBarTop: {
		enabled: true,
		left: { enabled: true },
		right: { enabled: true },
	},
	controlsBar: {
		enabled: true,
		left: { enabled: true },
		right: { enabled: true },
	},
	timeline: { enabled: true },
	interactionArea: {
		enabled: true,
		playPause: { enabled: true },
		leftSeekBlock: { enabled: true },
		rightSeekBlock: { enabled: true },
		bufferLoader: { enabled: true },
		seekFlash: { enabled: true },
		captionsOverlay: { enabled: true },
	},
}

const sampleEvents = [
	{
		id: "evt-pop-1",
		title: "Product Feature Tooltip",
		startTime: 8.5,
		endTime: 8.5,
		description: "Display overlay linking to documentation",
	},
	{
		id: "evt-analytics-half",
		title: "50% Retention Milestone",
		startTime: 15.0,
		endTime: 15.0,
		description: "Track user reaching the midpoint"
	},
	{
		id: "evt-cta-btn",
		title: "Buy Now Overlay Button",
		startTime: 24.0,
		endTime: 24.0,
		description: "Injects an interactive button overlay onto the player canvas"
	}
] as TimelineEvent[]

const timelineData: TimelineData = {
	// chapters: [
	// 	{
	// 		id: "ch-1",
	// 		title: "Introduction to Hooks",
	// 		startTime: 0,
	// 		endTime: 130 // 0:00 - 0:06
	// 	},
	// 	{
	// 		id: "ch-2",
	// 		title: "Core Feature Demo",
	// 		startTime: 130,
	// 		endTime: 180 // 0:06 - 0:22
	// 	},
	// 	{
	// 		id: "ch-3",
	// 		title: "Pricing & Outro",
	// 		startTime: 180,
	// 		endTime: 330 // 0:22 - 0:30
	// 	}
	// ],
	events: sampleEvents
}


function App () {
	return (
		<div style={{ padding: '20px', fontFamily: 'sans-serif' }}>

			{/* TYPE: Normal */}

			{/* <VideoPlayer timelineData={timelineData} src='./test-files/video/Elephants Dream/ed_1024.mp4' >
				<track kind="subtitles" id='/test-files/video/Elephants Dream/subtitles/en.vtt' src="/test-files/video/Elephants Dream/subtitles/en.vtt" srcLang="en" label="English" default />
				<track kind="chapters" id='/test-files/video/Elephants Dream/chapters/chapters.vtt' src="/test-files/video/Elephants Dream/chapters/chapters.vtt" srcLang="en" default label="Chapters" />
			</VideoPlayer> */}

			{/* TYPE: ABS */}
			<VideoPlayer loop layout={layout} timelineData={timelineData} src='https://devstreaming-cdn.apple.com/videos/streaming/examples/adv_dv_atmos/main.m3u8'>
				<track kind="subtitles" id='/test-files/video/Elephants Dream/subtitles/en.vtt' src="/test-files/video/Elephants Dream/subtitles/en.vtt" srcLang="en" label="English" default />
				<track kind="chapters" id='/test-files/video/Elephants Dream/chapters/chapters.vtt' src="/test-files/video/Elephants Dream/chapters/chapters.vtt" srcLang="en" default label="Chapters" />
			</VideoPlayer>

		</div>
	)
}

export default App
// </div >
// 			<video controls src="./test-files/video/Elephants Dream/ed_1024.mp4">
// 				<track kind="subtitles" src="/test-files/video/Elephants Dream/subtitles/en.vtt" srcLang="en" label="English" default />
// 				<track kind="chapters" src="/test-files/video/Elephants Dream/chapters/chapters.vtt" srcLang="en" label="Chapters" />
// 			</video>
// 			<div>
// 				<h2>Base Audio Player</h2>
// 			</div>


// const myVideoTracks: TrackProps[] = [
// 	{ kind: "subtitles", src: "/test-files/video/Elephants Dream/subtitles/en.vtt", language: "en", label: "English", default: true },
// 	{ kind: "subtitles", src: "/test-files/video/Elephants Dream/subtitles/fr.vtt", language: "fr", label: "French" },
// 	{ kind: "subtitles", src: "/test-files/video/Elephants Dream/chapters/hi.vtt", language: "hi", label: "Hindi" }
// ]