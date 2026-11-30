import type { KeyboardAction } from './defaults'
import type { ResolvedCustomKeyboardAction } from './types'

/** Marks the shortcuts overlay, the one dialog inside which arrows, Enter, Space and Escape still reach shortcuts. */
export const SHORTCUTS_OVERLAY_ATTRIBUTE = 'data-infyn8-shortcuts'

/**
 * Marks the area over the video. It is a `role="button"` for pointer users and screen readers, but Space and the
 * other keys pressed on it (it takes focus when the video is clicked) go to the shortcuts, so they stay rebindable.
 */
export const INTERACTION_AREA_ATTRIBUTE = 'data-infyn8-interaction-area'

/** Why a key press does not run a shortcut. Only `'repeat'` is still the player's key, so its default is still prevented. */
export type IgnoreReason = 'prevented' | 'composing' | 'editable' | 'slider' | 'menu' | 'button' | 'repeat' | 'modifier'

type GuardedAction = KeyboardAction | ResolvedCustomKeyboardAction

const TOGGLE_ACTIONS: ReadonlySet<KeyboardAction> = new Set( ['togglePlay', 'toggleMute', 'toggleFullscreen', 'togglePiP', 'toggleCaptions', 'showShortcuts'] )

const ARROW_KEYS = new Set( ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] )
const SLIDER_KEYS = new Set( [...ARROW_KEYS, 'Home', 'End', 'PageUp', 'PageDown'] )
const MENU_KEYS = new Set( [...ARROW_KEYS, 'Enter', ' ', 'Escape'] )
const BUTTON_KEYS = new Set( ['Enter', ' '] )

const isEditable = ( target: Element ): boolean => {
	if ( target instanceof HTMLInputElement ) return target.type !== 'range'
	if ( target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement ) return true
	// jsdom has no `isContentEditable`, so read the nearest `contenteditable` attribute.
	const editable = target.closest( '[contenteditable]' )
	return editable !== null && editable.getAttribute( 'contenteditable' ) !== 'false'
}

const isSlider = ( target: Element ): boolean =>
	( target instanceof HTMLInputElement && target.type === 'range' ) || target.closest( '[role=slider]' ) !== null

const isInMenu = ( target: Element ): boolean => {
	const container = target.closest( '[role=menu], [role=listbox], [role=dialog]' )
	return container !== null && !container.hasAttribute( SHORTCUTS_OVERLAY_ATTRIBUTE )
}

const isButton = ( target: Element ): boolean => {
	const button = target.closest( 'button, [role=button]' )
	return button !== null && !button.hasAttribute( INTERACTION_AREA_ATTRIBUTE )
}

const blocksRepeat = ( action: GuardedAction ): boolean => typeof action === 'string' ? TOGGLE_ACTIONS.has( action ) : !action.repeat

/**
 * Why `event` must not run `action` (the built-in or custom action it matched, or `null` when it matched none),
 * or `null` when it may. The target is `composedPath()[0]`, so keys typed inside a shadow root are seen as such.
 */
export function getIgnoreReason ( event: KeyboardEvent, action: GuardedAction | null ): IgnoreReason | null {
	if ( event.defaultPrevented ) return 'prevented'
	if ( event.isComposing ) return 'composing'

	const target = event.composedPath()[0] ?? event.target
	if ( target instanceof Element ) {
		if ( isEditable( target ) ) return 'editable'
		if ( isSlider( target ) && SLIDER_KEYS.has( event.key ) ) return 'slider'
		if ( isInMenu( target ) && MENU_KEYS.has( event.key ) ) return 'menu'
		if ( isButton( target ) && BUTTON_KEYS.has( event.key ) ) return 'button'
	}

	if ( action === null ) return event.ctrlKey || event.altKey || event.metaKey ? 'modifier' : null
	if ( event.repeat && blocksRepeat( action ) ) return 'repeat'
	return null
}

/** Whether `event` must not run `action`. See {@link getIgnoreReason}. */
export function shouldIgnore ( event: KeyboardEvent, action: GuardedAction | null ): boolean {
	return getIgnoreReason( event, action ) !== null
}
