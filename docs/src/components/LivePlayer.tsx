import { lazy, Suspense } from 'react'
import BrowserOnly from '@docusaurus/BrowserOnly'
import type { VideoPlayerProps } from '@infyn8/react/video-player'
import '@infyn8/react/video-player/styles.css'
import { Credits } from '../playground/Credits'
import { SINTEL_HLS, SOURCES, sourceCredits } from '../playground/sources'
import { sourceTracks } from '../playground/sourceTracks'
import styles from './LivePlayer.module.css'

// Imported lazily inside <BrowserOnly> so the player module never runs during SSR.
const VideoPlayer = lazy( () => import( '@infyn8/react/video-player' ).then( ( m ) => ( { default: m.VideoPlayer } ) ) )

export const HLS_TEST_STREAM = SINTEL_HLS.src

/** Sintel with its poster, timeline preview, subtitles and chapters: `<LivePlayer {...SINTEL_FULL} />`. */
export const SINTEL_FULL: VideoPlayerProps = {
	src: SINTEL_HLS.src,
	poster: SINTEL_HLS.poster,
	preview: SINTEL_HLS.preview,
	// The host sends CORS headers; the cross-origin tracks load only with this.
	crossOrigin: 'anonymous',
	children: sourceTracks( SINTEL_HLS, true ),
}

export default function LivePlayer( props: VideoPlayerProps ) {
	const fallback = <div className={styles.placeholder}>Loading player…</div>
	const credits = sourceCredits( SOURCES.filter( ( source ) => source.src === props.src ) )

	return (
		<figure className={styles.figure}>
			<div className={styles.frame}>
				<BrowserOnly fallback={fallback}>
					{() => (
						<Suspense fallback={fallback}>
							<VideoPlayer {...props} />
						</Suspense>
					)}
				</BrowserOnly>
			</div>
			{credits.length > 0 && (
				<figcaption>
					<Credits credits={credits} className={styles.credits} />
				</figcaption>
			)}
		</figure>
	)
}
