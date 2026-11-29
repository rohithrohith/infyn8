// @vitest-environment node
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { TrackProps } from '../../types/video-player/player.types'
import { VideoPlayer } from '../../video-player'

describe( '<VideoPlayer> on the server', () => {
	it( 'renders to a string without touching browser globals', () => {
		expect( typeof window ).toBe( 'undefined' )

		const html = renderToString(
			<VideoPlayer
				src="video.m3u8"
				tracks={[{ src: 'captions.vtt', language: 'en', label: 'English' }] as TrackProps[]}
				timelineData={{ chapters: [{ id: 'intro', title: 'Intro', startTime: 0, endTime: 10 }] }}
			/>,
		)

		expect( html ).toContain( '<video' )
	} )
} )
