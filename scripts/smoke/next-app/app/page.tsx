// A Server Component: the root entry and `/utils` have no "use client" and must import on the server; the
// player renders through the client wrapper and is prerendered by `next build`.
import { getPlayerConfig } from '@infyn8/react'
import { formatTime } from '@infyn8/react/utils'

import Player from './components/Player'
import SourceType from './components/SourceType'

export default function Page () {
	const { playbackRateOptions } = getPlayerConfig()

	return (
		<main>
			<Player src="https://example.com/video.mp4" />
			<Player src="https://example.com/stream.m3u8" />
			<p>Speeds: {playbackRateOptions.join( ', ' )}</p>
			<p>Length: {formatTime( 3723 )}</p>
			<SourceType src="https://example.com/stream.m3u8" />
		</main>
	)
}
