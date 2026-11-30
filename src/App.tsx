import { useEffect, useRef, useState } from 'react'
import { PlayButton, Timeline, VideoPlayer, VideoPlayerButton, useVideoPlayerEvent, useVideoPlayerInstance, type VideoPlayerInstance, type VideoPlayerLayout } from './video-player'
import { TimelineData, TimelineEvent, TrackProps } from './types/video-player/player.types'

// Every region flagged on, as a switchboard for manually checking the layout: flip an `enabled`
// to false, or edit a group, to see that region change.
const layout: VideoPlayerLayout = {
	controlsBarTop: { enabled: true },
	controlsBar: { enabled: true },
	topRight: { enabled: true },
	timeline: { enabled: true },
	interactionArea: {
		enabled: true,
		playPause: { enabled: true },
		bufferLoader: { enabled: true },
		seekFlash: { enabled: true },
		captions: { enabled: true },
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
	chapters: [
		{
			id: "ch-1",
			title: "Introduction to Hooks",
			startTime: 0,
			endTime: 20 // 0:00 - 0:06
		},
		{
			id: "ch-2",
			title: "Core Feature Demo",
			startTime: 20,
			endTime: 35, // 0:06 - 0:22
			playable: false
		},
		{
			id: "ch-3",
			title: "Pricing & Outro",
			startTime: 35,
			endTime: 80 // 0:22 - 0:30
		}
	],
	events: sampleEvents
}

// Open the demo with `?debug` to see the player's debug logs (seek resolvers, key bindings, ...).
const loggerOptions = new URLSearchParams( window.location.search ).has( 'debug' ) ? { level: 'debug' } as const : undefined

// Renders inside the player (via `panel`), so it can listen through the hook and reach the instance from context.
function HookListeners () {
	const player = useVideoPlayerInstance()
	useVideoPlayerEvent( 'chapter:change', ( e ) => console.log( '[hook] chapter:change', e.detail.index, e.detail.chapter?.title ) )
	useVideoPlayerEvent( 'pause', () => console.log( '[hook] pause at', player.state.currentTime.toFixed( 2 ) ) )
	return null
}

// A custom bar for `controls={false}`: exported controls plus a button that drives the instance from context.
function CustomControlsBar () {
	const player = useVideoPlayerInstance()
	return (
		<div style={{ position: 'absolute', inset: 'auto 0 0 0', padding: '4px 12px', background: 'linear-gradient(transparent, rgba(0, 0, 0, 0.7))' }}>
			<Timeline />
			<div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
				<PlayButton />
				<VideoPlayerButton contentType="text" label="Skip intro" onClick={() => player.seekTo( 30 )} />
			</div>
		</div>
	)
}

interface EventLogEntry {
	id: number
	type: string
	at: string
	detail: string
}

const EVENT_LOG_LIMIT = 50
// Fire several times a second, so they stay hidden unless asked for.
const NOISY_EVENTS = new Set( ['timeupdate', 'progress'] )

// One line of JSON with numbers rounded; tolerates circular or unserializable payloads.
function formatDetail ( detail: unknown ): string {
	if ( detail === undefined ) return ''

	const seen = new WeakSet<object>()
	try {
		const text = JSON.stringify( detail, ( _key, value: unknown ) => {
			if ( typeof value === 'number' ) return Math.round( value * 100 ) / 100
			if ( typeof value === 'object' && value !== null ) {
				if ( seen.has( value ) ) return '[circular]'
				seen.add( value )
			}
			return value
		} )
		return text.length > 160 ? `${text.slice( 0, 160 )}…` : text
	} catch {
		return '[unserializable]'
	}
}

function App () {
	const playerRef = useRef<VideoPlayerInstance>( null )
	const showNoisyRef = useRef<HTMLInputElement>( null )
	const nextLogId = useRef( 0 )
	const [eventLog, setEventLog] = useState<EventLogEntry[]>( [] )

	// Registered on mount, before the media has loaded.
	useEffect( () => playerRef.current?.on( 'seeked', ( e ) => console.log( '[ref] seeked', e.detail.time.toFixed( 2 ) ) ), [] )

	useEffect( () => playerRef.current?.on( '*', ( e ) => {
		if ( NOISY_EVENTS.has( e.type ) && !showNoisyRef.current?.checked ) return

		const entry: EventLogEntry = {
			id: nextLogId.current++,
			type: e.type,
			at: ( e.player.video?.currentTime ?? 0 ).toFixed( 2 ),
			detail: formatDetail( e.detail ),
		}
		setEventLog( ( log ) => [entry, ...log].slice( 0, EVENT_LOG_LIMIT ) )
	} ), [] )

	return (
		<div style={{ fontFamily: 'sans-serif' }}>

			{/* TYPE: Normal */}

			{/* <VideoPlayer timelineData={timelineData} src='./test-files/video/Elephants Dream/ed_1024.mp4' >
				<track kind="subtitles" id='/test-files/video/Elephants Dream/subtitles/en.vtt' src="/test-files/video/Elephants Dream/subtitles/en.vtt" srcLang="en" label="English" default />
				<track kind="chapters" id='/test-files/video/Elephants Dream/chapters/chapters.vtt' src="/test-files/video/Elephants Dream/chapters/chapters.vtt" srcLang="en" default label="Chapters" />
			</VideoPlayer> */}

			{/* TYPE: ABS */}
			<VideoPlayer
				ref={playerRef}
				logger={loggerOptions}
				loop
				layout={layout}
				timelineData={timelineData}
				src='https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'
				panel={<HookListeners />}
				onPlay={() => console.log( '[prop] play' )}
				onTimeUpdate={( e ) => console.log( '[prop] timeupdate', e.detail.time.toFixed( 2 ) )}
			>
				{/* <track kind="chapters" id='/test-files/video/Elephants Dream/chapters/chapters.vtt' src="/test-files/video/Elephants Dream/chapters/chapters.vtt" srcLang="en" default label="Chapters" /> */}
			</VideoPlayer>

			{/* TYPE: Normal (second player on the page, for instance isolation) */}
			<VideoPlayer src='./test-files/video/Elephants Dream/ed_1024.mp4'>
				<track kind="subtitles" src="/test-files/video/Elephants Dream/subtitles/en.vtt" srcLang="en" label="English" />
			</VideoPlayer>

			{/* TYPE: Custom controls (controls={false} + building blocks) */}
			<VideoPlayer src='./test-files/video/Elephants Dream/ed_1024.mp4' controls={false}>
				<CustomControlsBar />
			</VideoPlayer>

			<section style={{ marginTop: 16 }}>
				<h3 style={{ margin: '0 0 8px' }}>
					Event log
					<small style={{ fontWeight: 'normal', marginLeft: 8 }}>(last {EVENT_LOG_LIMIT}, newest first, via ref.on('*'))</small>
				</h3>
				<label style={{ display: 'inline-block', marginBottom: 8, fontSize: 14 }}>
					<input ref={showNoisyRef} type="checkbox" /> show timeupdate &amp; progress
				</label>
				<button
					type="button"
					style={{ marginLeft: 12 }}
					onClick={() => setEventLog( [] )}
				>
					Clear
				</button>
				<ol
					data-testid="event-log"
					style={{ maxHeight: 320, overflowY: 'auto', margin: 0, padding: 8, listStyle: 'none', fontFamily: 'monospace', fontSize: 13, background: '#f4f4f5', borderRadius: 6 }}
				>
					{eventLog.length === 0 && <li style={{ color: '#71717a' }}>No events yet.</li>}
					{eventLog.map( ( entry ) => (
						<li key={entry.id} style={{ padding: '2px 0', borderBottom: '1px solid #e4e4e7', overflowWrap: 'anywhere' }}>
							<span style={{ color: '#71717a' }}>{entry.at}s</span>
							{' '}
							<strong>{entry.type}</strong>
							{entry.detail && <span style={{ color: '#3f3f46' }}> {entry.detail}</span>}
						</li>
					) )}
				</ol>
			</section>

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