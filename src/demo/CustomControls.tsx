import { PlayButton, Timeline, VideoPlayerButton, useVideoPlayerInstance, type ErrorOverlayProps } from '@infyn8/react/video-player'

/** A custom control driven through the instance from context; used in the custom layout and the custom bar. */
export function SkipButton () {
	const player = useVideoPlayerInstance()
	return <VideoPlayerButton contentType="text" label="+30s" tooltip="Custom: skip 30 s" onClick={() => player.seekTo( player.state.currentTime + 30 )} />
}

/** The bar shown with `controls={false}`: exported building blocks plus a custom button. */
export function QaCustomControlsBar () {
	return (
		<div className="pg-custom-bar">
			<Timeline />
			<div className="pg-custom-bar__row">
				<PlayButton />
				<SkipButton />
			</div>
		</div>
	)
}

/** `components.Spinner` override. */
export function QaSpinner () {
	return (
		<div className="pg-spinner" role="status">
			<span className="pg-spinner__dot" />
			<span>QA spinner: buffering…</span>
		</div>
	)
}

/** `components.ErrorOverlay` override. */
export function QaErrorOverlay ( { error, retry }: ErrorOverlayProps ) {
	return (
		<div className="pg-error-overlay" role="alert">
			<strong>QA error overlay</strong>
			<code>code {String( error.code )}{error.message ? `: ${error.message}` : ''}</code>
			<button type="button" onClick={retry}>Retry</button>
		</div>
	)
}
