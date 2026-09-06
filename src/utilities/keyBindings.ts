import type { KeyBindingAction, KeyBindingsMap } from '../types/video-player/player.types'
import { DEFAULT_KEY_BINDINGS } from '../constants/keyBindings'

export interface ResolvedKeyBindings {
	keyBindings: KeyBindingsMap
	actionsByKey: Partial<Record<string, KeyBindingAction>>
}

// Layers are applied in order (e.g. global config, then per-instance override).
// A later layer reassigning a key already claimed by a *different* action wins
// that key and warns in dev - "most recently defined binding wins".
export function resolveKeyBindings ( ...layers: Array<Partial<KeyBindingsMap> | undefined> ): ResolvedKeyBindings {
	const keyBindings: KeyBindingsMap = { ...DEFAULT_KEY_BINDINGS }
	const actionsByKey: Partial<Record<string, KeyBindingAction>> = {}

	for ( const action of Object.keys( DEFAULT_KEY_BINDINGS ) as KeyBindingAction[] ) {
		actionsByKey[DEFAULT_KEY_BINDINGS[action]] = action
	}

	for ( const layer of layers ) {
		if ( !layer ) continue

		for ( const [action, key] of Object.entries( layer ) as [KeyBindingAction, string][] ) {
			if ( !key ) continue

			const previousKey = keyBindings[action]
			if ( previousKey !== key && actionsByKey[previousKey] === action ) {
				delete actionsByKey[previousKey]
			}

			keyBindings[action] = key

			const existingAction = actionsByKey[key]
			if ( process.env.NODE_ENV !== 'production' && existingAction && existingAction !== action ) {
				console.warn(
					`[buffed-renderer] Key binding conflict: "${key}" was bound to "${existingAction}", now reassigned to "${action}".`
				)
			}
			actionsByKey[key] = action
		}
	}

	return { keyBindings, actionsByKey }
}

const KEY_LABELS: Record<string, string> = {
	Space: 'Space',
	ArrowUp: '↑',
	ArrowDown: '↓',
	ArrowLeft: '←',
	ArrowRight: '→',
}

export function getKeyBindingLabel ( key: string ): string {
	if ( KEY_LABELS[key] ) return KEY_LABELS[key]
	if ( key.startsWith( 'Key' ) ) return key.slice( 3 )
	if ( key.startsWith( 'Digit' ) ) return key.slice( 5 )
	return key
}
