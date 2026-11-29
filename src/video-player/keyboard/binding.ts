/** Platform used to resolve `Mod` (Meta on macOS, Ctrl elsewhere) and to pick key labels. */
export type KeyboardPlatform = 'mac' | 'other'

/**
 * A key binding: optional modifiers and a key joined by `+`, e.g. `'k'`, `'Shift+ArrowRight'`, `'Mod+k'`, `'KeyM'`.
 * Modifiers are `Shift`, `Alt`, `Ctrl`, `Meta` and `Mod`.
 */
export type KeyBinding = string

/** A {@link KeyBinding} split into its key and modifiers. */
export interface ParsedBinding {
	/** Lowercased for letters; `' '` for Space; the `event.code` value when `matchBy` is `'code'`. */
	key: string
	/** `'code'` for `KeyX` / `DigitN` bindings (physical key, layout-independent), `'key'` otherwise. */
	matchBy: 'key' | 'code'
	/** Shift must be held. Ignored for single non-letter keys such as `'?'`, where Shift is part of typing them. */
	shift: boolean
	alt: boolean
	ctrl: boolean
	meta: boolean
	/** `Mod`: Meta on macOS, Ctrl elsewhere. */
	mod: boolean
}

/** The parts of a `KeyboardEvent` a binding is matched against. */
export type KeyEventLike = Pick<KeyboardEvent, 'key' | 'code' | 'shiftKey' | 'altKey' | 'ctrlKey' | 'metaKey'>

type Modifier = 'shift' | 'alt' | 'ctrl' | 'meta' | 'mod'

const MODIFIERS: Record<string, Modifier> = {
	shift: 'shift',
	alt: 'alt',
	ctrl: 'ctrl',
	meta: 'meta',
	mod: 'mod',
}

const CODE_KEY = /^(Key[A-Z]|Digit[0-9])$/
const NAMED_KEY = /^[A-Z][A-Za-z0-9]+$/

const isLetter = ( char: string ): boolean => char.toLowerCase() !== char.toUpperCase()

// Shift is part of producing '?', '>' or '<', so it is not required (or rejected) for those keys.
export const ignoresShift = ( { key, matchBy }: ParsedBinding ): boolean => matchBy === 'key' && key.length === 1 && key !== ' ' && !isLetter( key )

function splitBinding ( binding: string ): { modifiers: string[], key: string } {
	// A trailing '+' after a separator (or on its own) is the '+' key itself: '+', 'Shift++'.
	if ( binding === '+' ) return { modifiers: [], key: '+' }
	if ( binding.endsWith( '++' ) ) return { modifiers: binding.slice( 0, -2 ).split( '+' ), key: '+' }

	const parts = binding.split( '+' )
	return { modifiers: parts.slice( 0, -1 ), key: parts[parts.length - 1] }
}

function normalizeKey ( key: string, binding: string ): Pick<ParsedBinding, 'key' | 'matchBy'> {
	if ( key === ' ' || key === 'Space' ) return { key: ' ', matchBy: 'key' }
	if ( key.length === 1 ) return { key: key.toLowerCase(), matchBy: 'key' }
	if ( CODE_KEY.test( key ) ) return { key, matchBy: 'code' }
	if ( key.toLowerCase() in MODIFIERS ) throw new Error( `Invalid key binding "${binding}": "${key}" is a modifier, not a key.` )
	if ( NAMED_KEY.test( key ) ) return { key, matchBy: 'key' }
	throw new Error( `Invalid key binding "${binding}": unknown key "${key}".` )
}

/** Parses a {@link KeyBinding}. Throws an `Error` naming the problem for an empty key, unknown modifier or repeated modifier. */
export function parseBinding ( binding: KeyBinding ): ParsedBinding {
	const { modifiers, key } = splitBinding( binding )
	if ( key === '' ) throw new Error( `Invalid key binding "${binding}": missing key.` )

	const parsed: ParsedBinding = { ...normalizeKey( key, binding ), shift: false, alt: false, ctrl: false, meta: false, mod: false }

	for ( const name of modifiers ) {
		const modifier = MODIFIERS[name.toLowerCase()]
		if ( !modifier ) throw new Error( `Invalid key binding "${binding}": unknown modifier "${name}". Use Shift, Alt, Ctrl, Meta or Mod.` )
		if ( parsed[modifier] ) throw new Error( `Invalid key binding "${binding}": modifier "${name}" is repeated.` )
		parsed[modifier] = true
	}

	return parsed
}

/** A canonical form of `parsed`: two bindings with the same signature match the same key presses. `Mod` stays distinct from Ctrl and Meta. */
export function bindingSignature ( parsed: ParsedBinding ): string {
	const shift = parsed.shift && !ignoresShift( parsed )
	const modifiers = [parsed.ctrl && 'ctrl', parsed.alt && 'alt', parsed.meta && 'meta', parsed.mod && 'mod', shift && 'shift'].filter( Boolean )
	return [...modifiers, `${parsed.matchBy}:${parsed.key}`].join( '+' )
}

/** Whether `event` triggers `parsed` on `platform`. Ctrl, Alt and Meta must match exactly; Shift too, except for single non-letter keys. */
export function matchesBinding ( event: KeyEventLike, parsed: ParsedBinding, platform: KeyboardPlatform ): boolean {
	const ctrl = parsed.ctrl || ( parsed.mod && platform === 'other' )
	const meta = parsed.meta || ( parsed.mod && platform === 'mac' )

	if ( event.ctrlKey !== ctrl || event.metaKey !== meta || event.altKey !== parsed.alt ) return false
	if ( !ignoresShift( parsed ) && event.shiftKey !== parsed.shift ) return false

	if ( parsed.matchBy === 'code' ) return event.code === parsed.key
	if ( parsed.key.length === 1 && isLetter( parsed.key ) ) return event.key.toLowerCase() === parsed.key
	return event.key === parsed.key
}

interface NavigatorUAData {
	platform: string
}

/** The current platform, from `navigator`. Returns `'other'` when there is no `navigator` (e.g. during SSR). */
export function detectPlatform (): KeyboardPlatform {
	if ( typeof navigator === 'undefined' ) return 'other'

	const uaData = ( navigator as Navigator & { userAgentData?: NavigatorUAData } ).userAgentData
	const platform = uaData?.platform || navigator.platform || ''
	return /mac|iphone|ipad|ipod/i.test( platform ) ? 'mac' : 'other'
}
