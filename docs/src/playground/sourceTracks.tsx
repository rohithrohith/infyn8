import type { PlaygroundSource } from './sources'

// Plain <track> elements, not a component: VideoPlayer moves only direct <track> children into the <video>.
export function sourceTracks ( source: PlaygroundSource, withChapters: boolean ) {
	const subtitles = source.tracks.map( ( track ) => (
		<track
			key={track.src}
			kind="subtitles"
			src={track.src}
			srcLang={track.srcLang}
			label={track.label}
			default={track.default}
		/>
	) )

	if ( !withChapters || !source.chaptersSrc ) return subtitles

	return [
		...subtitles,
		<track
			key={source.chaptersSrc}
			kind="chapters"
			src={source.chaptersSrc}
			srcLang="en"
			label="Chapters"
			default
		/>,
	]
}
