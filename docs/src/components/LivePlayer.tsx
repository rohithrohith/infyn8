import { lazy, Suspense } from 'react'
import BrowserOnly from '@docusaurus/BrowserOnly'
import type { VideoPlayerProps } from '@infyn8/react/video-player'
import '@infyn8/react/video-player/styles.css'
import styles from './LivePlayer.module.css'

// Imported lazily inside <BrowserOnly> so the player module never runs during SSR.
const VideoPlayer = lazy( () => import( '@infyn8/react/video-player' ).then( ( m ) => ( { default: m.VideoPlayer } ) ) )

export const HLS_TEST_STREAM = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'

export default function LivePlayer( props: VideoPlayerProps ) {
	const fallback = <div className={styles.placeholder}>Loading player…</div>

	return (
		<div className={styles.frame}>
			<BrowserOnly fallback={fallback}>
				{() => (
					<Suspense fallback={fallback}>
						<VideoPlayer {...props} />
					</Suspense>
				)}
			</BrowserOnly>
		</div>
	)
}
