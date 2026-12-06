import { createRoot } from 'react-dom/client'
import { VideoPlayer } from '../../video-player'

import '../../styles/video-player.scss'

// The player as a consumer gets it: the public entry and the shipped stylesheet, default props, no playground CSS
// or global reset. If a bug shows in the playground but not here, it is the playground's.
const ED = '/test-files/video/Elephants Dream'

createRoot( document.getElementById( 'root' )! ).render(
	<>
		<p><a href="/">QA playground</a></p>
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
