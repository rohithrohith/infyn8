// iPhone WebKit has no element Fullscreen API, so there the player fakes it: the target is fixed over the
// page (styled in video-player.scss) and the page stops scrolling underneath it.
const PSEUDO_FULLSCREEN_ATTRIBUTE = 'data-infyn8-pseudo-fullscreen'
const SCROLL_LOCK_ATTRIBUTE = 'data-infyn8-scroll-lock'

export const isPseudoFullscreen = ( target: HTMLElement ): boolean => target.hasAttribute( PSEUDO_FULLSCREEN_ATTRIBUTE )

export function setPseudoFullscreen ( target: HTMLElement, active: boolean ): void {
	target.toggleAttribute( PSEUDO_FULLSCREEN_ATTRIBUTE, active )
	document.documentElement.toggleAttribute( SCROLL_LOCK_ATTRIBUTE, active )
}
