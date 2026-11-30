import { FullscreenButton, PlayButton, TimeDisplay, Timeline, useVideoPlayerInstance, VideoPlayerButton } from '@infyn8/react/video-player'
import styles from './CustomControlsExample.module.css'

/** A custom control: `VideoPlayerButton` for the player's look, `useVideoPlayerInstance` to drive it. */
function SkipIntroButton () {
	const player = useVideoPlayerInstance()
	return <VideoPlayerButton contentType="text" label="Skip intro" onClick={() => player.seekTo( 30 )} />
}

/** The custom bar of the live example on the Build your own controls page. */
export default function CustomControlsBar () {
	return (
		<div className={styles.bar}>
			<Timeline />
			<div className={styles.row}>
				<PlayButton />
				<TimeDisplay />
				<span className={styles.spacer} />
				<SkipIntroButton />
				<FullscreenButton />
			</div>
		</div>
	)
}
