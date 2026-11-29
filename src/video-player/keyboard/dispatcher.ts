import type { Logger } from '../../shared/logger'
import type { VideoPlayerStoreState } from '../../types/video-player/player.types'
import type { VideoPlayerInstance } from '../instance'
import { matchesBinding, type KeyboardPlatform } from './binding'
import { KEYBOARD_ACTIONS, type KeyboardAction } from './defaults'
import { getIgnoreReason } from './guard'
import type { ResolvedBinding, ResolvedCustomKeyboardAction, ResolvedKeyboard } from './types'

/** The store actions the built-in shortcuts run. */
export type KeyboardPlayerActions = Pick<VideoPlayerStoreState['actions'],
	| 'togglePlay'
	| 'seekPlusTen'
	| 'seekMinusTen'
	| 'stepVolume'
	| 'toggleMute'
	| 'toggleFullScreen'
	| 'handlePiPToggle'
	| 'toggleCaptions'
	| 'seekToPercent'
	| 'seekToStart'
	| 'seekToEnd'
	| 'speedUp'
	| 'speedDown'
	| 'frameStep'
	| 'nextChapter'
	| 'prevChapter'
	| 'triggerSeekFlash'
>

export interface KeyboardDispatchContext {
	keyboard: ResolvedKeyboard
	platform: KeyboardPlatform
	actions: KeyboardPlayerActions
	/** Fires `'before:shortcut'`, and is the `player` passed to custom handlers. */
	player: VideoPlayerInstance
	/** The player's `keyboard` logger. */
	logger: Logger
	onShowShortcuts: () => void
}

type Match =
	| { custom: false, action: KeyboardAction, binding: ResolvedBinding }
	| { custom: true, action: ResolvedCustomKeyboardAction, binding: ResolvedBinding }

const VOLUME_STEP = 0.1

function findMatch ( event: KeyboardEvent, { keyboard, platform }: KeyboardDispatchContext ): Match | null {
	const find = ( bindings: ResolvedBinding[] ) => bindings.find( ( { parsed } ) => matchesBinding( event, parsed, platform ) )

	for ( const action of keyboard.actions ) {
		const binding = find( action.bindings )
		if ( binding ) return { custom: true, action, binding }
	}
	for ( const action of KEYBOARD_ACTIONS ) {
		const binding = find( keyboard.bindings[action] )
		if ( binding ) return { custom: false, action, binding }
	}
	return null
}

// The digit a `seekToPercent` binding names ('7', 'Digit7'), otherwise its position in the action's bindings.
function percentDigit ( binding: ResolvedBinding, bindings: ResolvedBinding[] ): number {
	const digit = /^(?:Digit)?([0-9])$/.exec( binding.parsed.key )
	return digit ? Number( digit[1] ) : bindings.indexOf( binding )
}

interface BuiltInRun {
	event: KeyboardEvent
	binding: ResolvedBinding
	ctx: KeyboardDispatchContext
	/** Shows the seek flash for a seek that moved `seconds` (signed). */
	flash: ( seconds: number ) => void
}

const BUILT_IN_ACTIONS: Record<KeyboardAction, ( run: BuiltInRun ) => unknown> = {
	togglePlay: ( { ctx } ) => ctx.actions.togglePlay(),
	seekForward: ( { ctx, flash } ) => flash( ctx.actions.seekPlusTen( 1, 'keyboard' ) ),
	seekBackward: ( { ctx, flash } ) => flash( -ctx.actions.seekMinusTen( 1, 'keyboard' ) ),
	volumeUp: ( { ctx } ) => ctx.actions.stepVolume( VOLUME_STEP ),
	volumeDown: ( { ctx } ) => ctx.actions.stepVolume( -VOLUME_STEP ),
	toggleMute: ( { ctx } ) => ctx.actions.toggleMute(),
	toggleFullscreen: ( { ctx } ) => ctx.actions.toggleFullScreen(),
	togglePiP: ( { ctx, event } ) => ctx.actions.handlePiPToggle( event ),
	toggleCaptions: ( { ctx } ) => ctx.actions.toggleCaptions(),
	seekToPercent: ( { ctx, binding, flash } ) => flash( ctx.actions.seekToPercent( percentDigit( binding, ctx.keyboard.bindings.seekToPercent ) * 10, 'keyboard' ) ),
	seekToStart: ( { ctx, flash } ) => flash( ctx.actions.seekToStart( 'keyboard' ) ),
	seekToEnd: ( { ctx, flash } ) => flash( ctx.actions.seekToEnd( 'keyboard' ) ),
	speedUp: ( { ctx } ) => ctx.actions.speedUp(),
	speedDown: ( { ctx } ) => ctx.actions.speedDown(),
	frameForward: ( { ctx } ) => ctx.actions.frameStep( 1, 'keyboard' ),
	frameBackward: ( { ctx } ) => ctx.actions.frameStep( -1, 'keyboard' ),
	nextChapter: ( { ctx, flash } ) => flash( ctx.actions.nextChapter( 'keyboard' ) ),
	prevChapter: ( { ctx, flash } ) => flash( ctx.actions.prevChapter( 'keyboard' ) ),
	showShortcuts: ( { ctx } ) => ctx.onShowShortcuts(),
}

/**
 * Runs the shortcut `event` matches, if any: applies the guard rules, calls `preventDefault()`, fires the cancelable
 * `'before:shortcut'` and then runs the action. A held key's repeats of a toggle (or of a custom action without
 * `repeat`) don't run it again, but their default is still prevented, so a held Space doesn't scroll the page.
 */
export function handleKeyboardEvent ( event: KeyboardEvent, ctx: KeyboardDispatchContext ): void {
	const { keyboard, player, logger } = ctx
	if ( !keyboard.enabled ) return

	const match = findMatch( event, ctx )
	const reason = getIgnoreReason( event, match?.action ?? null )
	if ( !match || ( reason !== null && reason !== 'repeat' ) ) return

	if ( !match.custom || match.action.preventDefault ) event.preventDefault()
	if ( reason === 'repeat' ) return

	const name = match.custom ? match.action.name : match.action
	const { binding } = match.binding
	if ( player.fire( 'before:shortcut', { action: name, binding }, event ).defaultPrevented ) return
	logger.debug( `${binding} → ${name}` )

	const fail = ( error: unknown ) => logger.error( `Shortcut "${name}" failed.`, error )
	const flash = ( seconds: number ) => {
		const amount = Math.round( Math.abs( seconds ) )
		if ( amount > 0 ) ctx.actions.triggerSeekFlash( seconds > 0 ? 'right' : 'left', amount )
	}

	try {
		const result: unknown = match.custom
			? match.action.handler( { player, event, binding } )
			: BUILT_IN_ACTIONS[match.action]( { event, binding: match.binding, ctx, flash } )
		if ( result instanceof Promise ) result.catch( fail )
	} catch ( error ) {
		fail( error )
	}
}
