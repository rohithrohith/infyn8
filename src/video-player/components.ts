import type { ComponentType, ReactElement, ReactNode } from 'react'
import type { VideoPlayerError } from './state'
import type { ShortcutsOverlayGroup } from './keyboard/overlay'

/** The buffering spinner. Rendered only while the player waits for data, so it takes no props. */
export type SpinnerProps = Record<never, never>

/** Shown over the video after a media error, in place of the controls. */
export interface ErrorOverlayProps {
	error: VideoPlayerError
	/** Reloads the source and resumes from where playback stopped. */
	retry: () => void
}

/** Shown over the video until playback first starts. The default renders nothing, so the native poster shows. */
export interface StartOverlayProps {
	/** The `poster` prop. */
	poster: string | undefined
	play: () => void
}

/** The play / pause button centered over the video on touch devices. */
export interface CenterPlayButtonProps {
	playing: boolean
	togglePlay: () => void
}

/** The seek amount shown after a double-tap or keyboard seek. */
export interface SeekFlashProps {
	side: 'left' | 'right'
	/** Seconds seeked, always positive. */
	amount: number
}

/** The keyboard shortcuts dialog. Rendered only while it is open. */
export interface ShortcutsOverlayProps {
	/** Every bound shortcut, grouped, with labels already in the player's strings. */
	groups: ShortcutsOverlayGroup[]
	close: () => void
}

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right'

/** The tooltip of a control button. Rendered only for buttons that have a label. */
export interface TooltipProps {
	label: ReactNode
	/** The button's shortcut, e.g. `'Space'`; `null` when it has none. */
	shortcut: string | null
	/** Below the button in the top control row, above it everywhere else. */
	placement: TooltipPlacement
	/** The button. Render it as is: it carries its own handlers and accessible name. */
	children: ReactElement
}

/** The internal pieces of the player that `components` can replace. */
export interface VideoPlayerComponents {
	Spinner: ComponentType<SpinnerProps>
	ErrorOverlay: ComponentType<ErrorOverlayProps>
	StartOverlay: ComponentType<StartOverlayProps>
	CenterPlayButton: ComponentType<CenterPlayButtonProps>
	SeekFlash: ComponentType<SeekFlashProps>
	ShortcutsOverlay: ComponentType<ShortcutsOverlayProps>
	Tooltip: ComponentType<TooltipProps>
}

/** Layers `b` over `a` per component. An `undefined` entry keeps the one below it. */
export function layerComponents (
	a: Partial<VideoPlayerComponents> = {},
	b: Partial<VideoPlayerComponents> = {}
): Partial<VideoPlayerComponents> {
	const merged: Partial<VideoPlayerComponents> = { ...a }
	for ( const [name, component] of Object.entries( b ) ) {
		if ( component !== undefined ) Object.assign( merged, { [name]: component } )
	}
	return merged
}
