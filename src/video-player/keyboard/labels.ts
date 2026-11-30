import { ignoresShift, parseBinding, type KeyBinding, type KeyboardPlatform, type ParsedBinding } from './binding'
import type { KeyboardAction } from './defaults'
import type { ResolvedBinding, ResolvedKeyboard } from './types'
import { DEFAULT_STRINGS, type VideoPlayerStrings } from '../strings'

/** A built-in action, or the name of a custom action from `keyboard.actions`. */
export type ShortcutAction = KeyboardAction | ( string & {} )

/** The strings shortcut labels take their key names from. */
export type KeyNameStrings = Pick<VideoPlayerStrings, 'keySpace' | 'keyCtrl' | 'keyAlt' | 'keyShift' | 'keyMeta'>

const KEY_LABELS: Record<string, string> = {
	ArrowUp: '↑',
	ArrowDown: '↓',
	ArrowLeft: '←',
	ArrowRight: '→',
}

// aria-keyshortcuts uses `event.key` values, except that Space and the '+' key need names.
const ARIA_KEYS: Record<string, string> = {
	' ': 'Space',
	'+': 'Plus',
}

interface Modifiers {
	ctrl: boolean
	alt: boolean
	shift: boolean
	meta: boolean
}

// `Mod` becomes Meta on macOS and Ctrl elsewhere; Shift is dropped where it is part of typing the key ('?').
function modifiersOf ( parsed: ParsedBinding, platform: KeyboardPlatform ): Modifiers {
	return {
		ctrl: parsed.ctrl || ( parsed.mod && platform === 'other' ),
		alt: parsed.alt,
		shift: parsed.shift && !ignoresShift( parsed ),
		meta: parsed.meta || ( parsed.mod && platform === 'mac' ),
	}
}

// The key as printed on the keycap: 'k' and 'KeyK' → 'K', 'Digit7' → '7'.
function keyName ( { key, matchBy }: ParsedBinding ): string {
	if ( matchBy === 'code' ) return key.slice( key.startsWith( 'Key' ) ? 3 : 5 )
	return key.length === 1 ? key.toUpperCase() : key
}

const toParsed = ( binding: KeyBinding | ParsedBinding ): ParsedBinding => typeof binding === 'string' ? parseBinding( binding ) : binding

/**
 * The text to show for `binding`: `'⇧→'` / `'⌘K'` on macOS, `'Shift+→'` / `'Ctrl+K'` elsewhere. `Space` and the
 * modifier names outside macOS come from `keyNames`, e.g. the player's `strings`.
 * Throws for an invalid binding string, such as `'Ctrl+'` or `'Foo+k'`.
 */
export function formatBinding ( binding: KeyBinding | ParsedBinding, platform: KeyboardPlatform, keyNames: KeyNameStrings = DEFAULT_STRINGS ): string {
	const parsed = toParsed( binding )
	const { ctrl, alt, shift, meta } = modifiersOf( parsed, platform )
	const key = parsed.key === ' ' ? keyNames.keySpace : KEY_LABELS[parsed.key] ?? keyName( parsed )

	if ( platform === 'mac' ) return [ctrl && '⌃', alt && '⌥', shift && '⇧', meta && '⌘', key].filter( Boolean ).join( '' )
	return [ctrl && keyNames.keyCtrl, alt && keyNames.keyAlt, shift && keyNames.keyShift, meta && keyNames.keyMeta, key].filter( Boolean ).join( '+' )
}

/** `binding` as an `aria-keyshortcuts` value, e.g. `'Shift+ArrowRight'`, `'Control+K'`, `'Space'`. */
export function toAriaKeyShortcuts ( binding: KeyBinding | ParsedBinding, platform: KeyboardPlatform ): string {
	const parsed = toParsed( binding )
	const { ctrl, alt, shift, meta } = modifiersOf( parsed, platform )
	const key = ARIA_KEYS[parsed.key] ?? keyName( parsed )
	return [ctrl && 'Control', alt && 'Alt', shift && 'Shift', meta && 'Meta', key].filter( Boolean ).join( '+' )
}

/** The resolved bindings of a built-in or custom action; empty when it is unbound or unknown. */
export function getActionBindings ( keyboard: ResolvedKeyboard, action: ShortcutAction ): ResolvedBinding[] {
	if ( Object.hasOwn( keyboard.bindings, action ) ) return keyboard.bindings[action as KeyboardAction]
	return keyboard.actions.find( ( custom ) => custom.name === action )?.bindings ?? []
}

/** The label of `action`'s first binding, or `null` when it has none or shortcuts are disabled. */
export function getShortcutLabel ( keyboard: ResolvedKeyboard, action: ShortcutAction, platform: KeyboardPlatform, keyNames?: KeyNameStrings ): string | null {
	const [first] = keyboard.enabled ? getActionBindings( keyboard, action ) : []
	return first ? formatBinding( first.parsed, platform, keyNames ) : null
}

/** Every binding of `action` as one `aria-keyshortcuts` value, or `undefined` when it has none or shortcuts are disabled. */
export function getAriaKeyShortcuts ( keyboard: ResolvedKeyboard, action: ShortcutAction, platform: KeyboardPlatform ): string | undefined {
	const bindings = keyboard.enabled ? getActionBindings( keyboard, action ) : []
	// 'k' and 'KeyK' are both 'K' here, so list each value once.
	const values = new Set( bindings.map( ( { parsed } ) => toAriaKeyShortcuts( parsed, platform ) ) )
	return values.size > 0 ? [...values].join( ' ' ) : undefined
}
