import type { KeyboardPlatform } from './binding'
import type { KeyboardAction } from './defaults'
import { formatBinding } from './labels'
import type { ResolvedBinding, ResolvedKeyboard } from './types'

export interface ShortcutsOverlayItem {
	/** A built-in action, or a custom action's name. */
	action: string
	description: string
	/** One label per binding, e.g. `['Space', 'K']`. */
	keys: string[]
}

export interface ShortcutsOverlayGroup {
	title: string
	items: ShortcutsOverlayItem[]
}

/** The group custom actions without a `group` are listed under. */
export const CUSTOM_SHORTCUTS_GROUP = 'Custom'

const BUILT_IN_GROUPS: ReadonlyArray<{ title: string, actions: Readonly<Partial<Record<KeyboardAction, string>>> }> = [
	{
		title: 'Playback',
		actions: {
			togglePlay: 'Play / pause',
			speedUp: 'Speed up',
			speedDown: 'Slow down',
			frameForward: 'Next frame (while paused)',
			frameBackward: 'Previous frame (while paused)',
		},
	},
	{
		title: 'Seeking',
		actions: {
			seekForward: 'Seek forward',
			seekBackward: 'Seek backward',
			seekToPercent: 'Seek to 0–90%',
			seekToStart: 'Go to start',
			seekToEnd: 'Go to end',
		},
	},
	{
		title: 'Volume',
		actions: {
			volumeUp: 'Volume up',
			volumeDown: 'Volume down',
			toggleMute: 'Mute / unmute',
		},
	},
	{
		title: 'Display',
		actions: {
			toggleFullscreen: 'Fullscreen',
			togglePiP: 'Picture-in-picture',
			toggleCaptions: 'Captions',
			showShortcuts: 'Keyboard shortcuts',
		},
	},
	{
		title: 'Chapters',
		actions: {
			nextChapter: 'Next chapter',
			prevChapter: 'Previous chapter',
		},
	},
]

// 'k' and 'KeyK' are both 'K', so list each label once.
const labelsOf = ( bindings: ResolvedBinding[], platform: KeyboardPlatform ): string[] =>
	[...new Set( bindings.map( ( { parsed } ) => formatBinding( parsed, platform ) ) )]

/**
 * Every bound shortcut for the shortcuts overlay, grouped: Playback, Seeking, Volume, Display, Chapters, then custom
 * groups in the order they first appear. A custom action whose `group` names a built-in group joins it.
 * Unbound actions and empty groups are left out.
 */
export function getShortcutsOverlayGroups ( keyboard: ResolvedKeyboard, platform: KeyboardPlatform ): ShortcutsOverlayGroup[] {
	const groups = new Map<string, ShortcutsOverlayItem[]>()
	const add = ( title: string, item: ShortcutsOverlayItem ) => {
		if ( item.keys.length === 0 ) return
		const items = groups.get( title ) ?? []
		items.push( item )
		groups.set( title, items )
	}

	for ( const { title, actions } of BUILT_IN_GROUPS ) {
		for ( const [action, description] of Object.entries( actions ) ) {
			add( title, { action, description, keys: labelsOf( keyboard.bindings[action as KeyboardAction], platform ) } )
		}
	}
	for ( const { name, label, group, bindings } of keyboard.actions ) {
		add( group, { action: name, description: label, keys: labelsOf( bindings, platform ) } )
	}

	return [...groups].map( ( [title, items] ) => ( { title, items } ) )
}
