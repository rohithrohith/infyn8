import { createRoot } from 'react-dom/client'
import { VideoPlayer } from '@infyn8/react/video-player'

import '@infyn8/react/video-player/styles.css'

// The player as a consumer gets it: the public entry and the shipped stylesheet, default props, no other CSS.
// The full playground lives in the docs site (`npm run docs:dev`, /playground).
// Elephants Dream © 2006 Blender Foundation / Netherlands Media Art Institute, CC BY 2.5. Its host sends CORS
// headers, which the cross-origin tracks need along with crossOrigin.
const ED = 'https://media.rohithravishankar.in/v1/video/Elephants-Dream'

createRoot( document.getElementById( 'root' )! ).render(
	<VideoPlayer src={`${ED}/ed_1024.mp4`} poster={`${ED}/poster.jpg`} crossOrigin="anonymous">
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
	</VideoPlayer>,
)
