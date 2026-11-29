import type { Logger } from '../../shared/logger'
import { bindingSignature, parseBinding, type KeyBinding } from './binding'
import { DEFAULT_KEYBOARD_BINDINGS, KEYBOARD_ACTIONS, type KeyboardAction } from './defaults'
import { CUSTOM_SHORTCUTS_GROUP } from './overlay'
import type { CustomKeyboardAction, KeyboardLayer, KeyboardOptions, ResolvedBinding, ResolvedCustomKeyboardAction, ResolvedKeyboard } from './types'

type Report = ( level: 'warn' | 'error', message: string ) => void

// Messages already logged per player logger, so re-resolving (e.g. on every prop change) doesn't repeat them.
const reported = new WeakMap<Logger, Set<string>>()

function createReporter ( logger: Logger ): Report {
	const keyboardLogger = logger.child( 'keyboard' )
	let seen = reported.get( logger )
	if ( !seen ) {
		seen = new Set()
		reported.set( logger, seen )
	}
	const messages = seen

	return ( level, message ) => {
		if ( messages.has( message ) ) return
		messages.add( message )
		keyboardLogger[level]( message )
	}
}

const isBuiltInAction = ( name: string ): name is KeyboardAction => Object.hasOwn( DEFAULT_KEYBOARD_BINDINGS, name )

const toOptions = ( layer: KeyboardLayer ): KeyboardOptions => typeof layer === 'boolean' ? { enabled: layer } : layer ?? {}

/** Merges `next` onto `base` the way a later layer applies: per action, per custom action name, and `enabled` / `scope` when set. */
export function mergeKeyboardLayers ( base: KeyboardLayer, next: KeyboardLayer ): KeyboardOptions {
	const a = toOptions( base )
	const b = toOptions( next )
	return {
		enabled: b.enabled ?? a.enabled,
		scope: b.scope ?? a.scope,
		bindings: { ...a.bindings, ...b.bindings },
		actions: { ...a.actions, ...b.actions },
	}
}

function parseKeys ( keys: KeyBinding | readonly KeyBinding[], owner: string, report: Report ): ResolvedBinding[] {
	const list: readonly unknown[] = Array.isArray( keys ) ? keys : [keys]
	const bindings: ResolvedBinding[] = []
	const signatures = new Set<string>()

	for ( const binding of list ) {
		try {
			if ( typeof binding !== 'string' ) throw new Error( `Invalid key binding ${JSON.stringify( binding )}: expected a string.` )
			const parsed = parseBinding( binding )
			const signature = bindingSignature( parsed )
			if ( signatures.has( signature ) ) continue
			signatures.add( signature )
			bindings.push( { binding, parsed } )
		} catch ( error ) {
			report( 'error', `${error instanceof Error ? error.message : String( error )} Ignoring it for "${owner}".` )
		}
	}

	return bindings
}

interface Claimant {
	owner: string
	custom: boolean
	// Later layers (and later keys within a layer) rank higher.
	rank: number
	bindings: ResolvedBinding[]
}

const outranks = ( a: Claimant, b: Claimant ): boolean => a.custom !== b.custom ? a.custom : a.rank > b.rank

// Leaves each key on one action: custom actions beat built-ins, then the higher rank wins.
function removeConflicts ( claimants: Claimant[], report: Report ): void {
	const winners = new Map<string, Claimant>()
	for ( const claimant of claimants ) {
		for ( const { parsed } of claimant.bindings ) {
			const signature = bindingSignature( parsed )
			const current = winners.get( signature )
			if ( !current || outranks( claimant, current ) ) winners.set( signature, claimant )
		}
	}

	for ( const claimant of claimants ) {
		claimant.bindings = claimant.bindings.filter( ( { binding, parsed } ) => {
			const winner = winners.get( bindingSignature( parsed ) )
			if ( !winner || winner === claimant ) return true
			report( 'warn', `Key binding conflict: "${binding}" is bound to both "${claimant.owner}" and "${winner.owner}"; "${winner.owner}" keeps it.` )
			return false
		} )
	}
}

/**
 * Merges keyboard layers in order (built-in defaults ← `configurePlayer()` ← `<VideoPlayer>`) and parses every binding.
 * Invalid bindings and conflicts are logged once per `logger` under its `keyboard` child; this never throws.
 */
export function resolveKeyboardOptions ( layers: readonly KeyboardLayer[], logger: Logger ): ResolvedKeyboard {
	const report = createReporter( logger )
	let enabled = true
	let scope: ResolvedKeyboard['scope'] = 'focus'
	let rank = 0

	const builtIn = new Map<KeyboardAction, { keys: KeyBinding | readonly KeyBinding[] | null, rank: number }>()
	for ( const action of KEYBOARD_ACTIONS ) builtIn.set( action, { keys: DEFAULT_KEYBOARD_BINDINGS[action], rank: rank++ } )
	const custom = new Map<string, { action: CustomKeyboardAction, rank: number }>()

	for ( const layer of layers ) {
		const options = toOptions( layer )
		if ( options.enabled !== undefined ) enabled = options.enabled
		if ( options.scope !== undefined ) scope = options.scope

		for ( const [action, keys] of Object.entries( options.bindings ?? {} ) ) {
			if ( !isBuiltInAction( action ) ) {
				report( 'error', `Unknown keyboard action "${action}" in bindings; ignoring it. Add custom shortcuts with keyboard.actions.` )
				continue
			}
			if ( keys !== undefined ) builtIn.set( action, { keys, rank: rank++ } )
		}

		for ( const [name, action] of Object.entries( options.actions ?? {} ) ) {
			if ( isBuiltInAction( name ) ) {
				report( 'error', `Custom keyboard action "${name}" has the name of a built-in action; ignoring it. Rebind built-ins with keyboard.bindings.` )
				continue
			}
			if ( action === null ) custom.delete( name )
			else if ( typeof action?.handler !== 'function' ) report( 'error', `Custom keyboard action "${name}" has no handler; ignoring it.` )
			else custom.set( name, { action, rank: rank++ } )
		}
	}

	const builtInClaimants = [...builtIn].map( ( [action, entry] ): Claimant => ( {
		owner: action,
		custom: false,
		rank: entry.rank,
		bindings: entry.keys === null ? [] : parseKeys( entry.keys, action, report ),
	} ) )
	const customClaimants = [...custom].map( ( [name, entry] ): Claimant => ( {
		owner: name,
		custom: true,
		rank: entry.rank,
		bindings: parseKeys( entry.action.keys, name, report ),
	} ) )
	removeConflicts( [...builtInClaimants, ...customClaimants], report )

	const bindings = Object.fromEntries( builtInClaimants.map( ( { owner, bindings } ) => [owner, bindings] ) ) as ResolvedKeyboard['bindings']
	const actions = [...custom].map( ( [name, { action }], index ): ResolvedCustomKeyboardAction => ( {
		name,
		bindings: customClaimants[index].bindings,
		handler: action.handler,
		label: action.label ?? name,
		group: action.group ?? CUSTOM_SHORTCUTS_GROUP,
		repeat: action.repeat ?? false,
		preventDefault: action.preventDefault ?? true,
	} ) )

	return { enabled, scope, bindings, actions }
}
