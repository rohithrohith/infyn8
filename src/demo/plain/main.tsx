import { createRoot } from 'react-dom/client'
import { VideoPlayer } from '@infyn8/react/video-player'

import '@infyn8/react/video-player/styles.css'

// The player as a consumer gets it: the public entry and the shipped stylesheet, default props, no playground CSS
// or global reset. If a bug shows in the playground but not here, it is the playground's.
const ED = '/test-files/video/Elephants Dream'

// Inline, so the link is the only styled element and the page loads no stylesheet besides the player's.
const BACK_LINK_STYLE = {
	display: 'inline-block',
	margin: '12px 0',
	padding: '6px 12px',
	border: '1px solid #7f77dd',
	borderRadius: 999,
	color: '#5b52c7',
	font: '500 14px/1.4 system-ui, sans-serif',
	textDecoration: 'none',
}

createRoot( document.getElementById( 'root' )! ).render(
	<>
		<a href="/" style={BACK_LINK_STYLE}>
			← Back to playground
		</a>
		<VideoPlayer src={`${ED}/ed_1024.mp4`}>
			<track
				kind="subtitles"
				src={`${ED}/subtitles/en.vtt`}
				srcLang="en"
				label="English"
				default
			/>
			<track kind="subtitles" src={`${ED}/subtitles/fr.vtt`} srcLang="fr" label="French" />
			<track kind="subtitles" src={`${ED}/subtitles/hi.vtt`} srcLang="hi" label="Hindi" />
			<track
				kind="chapters"
				src={`${ED}/chapters/chapters.vtt`}
				srcLang="en"
				label="Chapters"
				default
			/>
		</VideoPlayer>
	</>,
)
