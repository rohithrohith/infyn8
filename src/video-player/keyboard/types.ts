import type { VideoPlayerInstance } from '../instance'
import type { KeyBinding, ParsedBinding } from './binding'
import type { KeyboardAction } from './defaults'

/** Where key presses are handled: inside the focused player, also while hovered, or anywhere on the page. */
export type KeyboardScope = 'focus' | 'hover' | 'global'

/** Bindings per built-in action. A layer replaces an action's bindings entirely; `null` unbinds it. */
export type KeyboardBindings = Partial<Record<KeyboardAction, KeyBinding | KeyBinding[] | null>>

export interface CustomKeyboardActionContext {
	player: VideoPlayerInstance
	event: KeyboardEvent
	/** The binding that matched, as written in `keys`. */
	binding: string
}

/** A shortcut action of your own, added with `keyboard.actions`. */
export interface CustomKeyboardAction {
	keys: KeyBinding | KeyBinding[]
	handler: ( context: CustomKeyboardActionContext ) => void
	/** Overlay and tooltip text. Defaults to the action name. */
	label?: string
	/** Shortcuts overlay group. Defaults to `'Custom'`. */
	group?: string
	/** Run again while the key is held. Defaults to `false`. */
	repeat?: boolean
	/** Call `preventDefault()` on the key event. Defaults to `true`. */
	preventDefault?: boolean
}

export interface KeyboardOptions {
	/** `false` disables every shortcut. */
	enabled?: boolean
	/** Defaults to `'focus'`. */
	scope?: KeyboardScope
	bindings?: KeyboardBindings
	/** Custom actions by name. `null` removes one set by an earlier layer. Names must not equal a built-in action. */
	actions?: Record<string, CustomKeyboardAction | null>
}

/** One `keyboard` value, as passed to `configurePlayer()` or `<VideoPlayer>`. `true` / `false` set `enabled` only. */
export type KeyboardLayer = boolean | KeyboardOptions | undefined

/** A binding with its parsed form, so key presses never re-parse it. */
export interface ResolvedBinding {
	binding: KeyBinding
	parsed: ParsedBinding
}

export interface ResolvedCustomKeyboardAction {
	name: string
	bindings: ResolvedBinding[]
	handler: CustomKeyboardAction['handler']
	label: string
	group: string
	repeat: boolean
	preventDefault: boolean
}

/** Keyboard options after merging defaults ← `configurePlayer()` ← `<VideoPlayer>` and removing conflicting bindings. */
export interface ResolvedKeyboard {
	enabled: boolean
	scope: KeyboardScope
	bindings: Record<KeyboardAction, ResolvedBinding[]>
	/** In the order they were first defined. */
	actions: ResolvedCustomKeyboardAction[]
}
