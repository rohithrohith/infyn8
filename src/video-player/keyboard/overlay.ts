import type { KeyboardPlatform } from './binding'
import type { KeyboardAction } from './defaults'
import { formatBinding } from './labels'
import type { ResolvedBinding, ResolvedKeyboard } from './types'
import { DEFAULT_STRINGS, type VideoPlayerStrings } from '../strings'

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

/** The group custom actions without a `group` are listed under; shown as `strings.shortcutsGroupCustom`. */
export const CUSTOM_SHORTCUTS_GROUP = 'Custom'

type StringKey = keyof VideoPlayerStrings

const BUILT_IN_GROUPS: ReadonlyArray<{ title: StringKey, actions: Readonly<Partial<Record<KeyboardAction, StringKey>>> }> = [
	{
		title: 'shortcutsGroupPlayback',
		actions: {
			togglePlay: 'shortcutTogglePlay',
			speedUp: 'shortcutSpeedUp',
			speedDown: 'shortcutSpeedDown',
			frameForward: 'shortcutFrameForward',
			frameBackward: 'shortcutFrameBackward',
		},
	},
	{
		title: 'shortcutsGroupSeeking',
		actions: {
			seekForward: 'shortcutSeekForward',
			seekBackward: 'shortcutSeekBackward',
			seekToPercent: 'shortcutSeekToPercent',
			seekToStart: 'shortcutSeekToStart',
			seekToEnd: 'shortcutSeekToEnd',
		},
	},
	{
		title: 'shortcutsGroupVolume',
		actions: {
			volumeUp: 'shortcutVolumeUp',
			volumeDown: 'shortcutVolumeDown',
			toggleMute: 'shortcutToggleMute',
		},
	},
	{
		title: 'shortcutsGroupDisplay',
		actions: {
			toggleFullscreen: 'shortcutToggleFullscreen',
			togglePiP: 'shortcutTogglePiP',
			toggleCaptions: 'shortcutToggleCaptions',
			showShortcuts: 'shortcutShowShortcuts',
		},
	},
	{
		title: 'shortcutsGroupChapters',
		actions: {
			nextChapter: 'shortcutNextChapter',
			prevChapter: 'shortcutPrevChapter',
		},
	},
]

// 'k' and 'KeyK' are both 'K', so list each label once.
const labelsOf = ( bindings: ResolvedBinding[], platform: KeyboardPlatform, strings: VideoPlayerStrings ): string[] =>
	[...new Set( bindings.map( ( { parsed } ) => formatBinding( parsed, platform, strings ) ) )]

// A custom `group` naming a built-in group in English joins it whatever the language; any other name is shown as given.
function customGroupTitle ( group: string, strings: VideoPlayerStrings ): string {
	if ( group === CUSTOM_SHORTCUTS_GROUP ) return strings.shortcutsGroupCustom
	const builtIn = BUILT_IN_GROUPS.find( ( { title } ) => DEFAULT_STRINGS[title] === group )
	return builtIn ? strings[builtIn.title] : group
}

/**
 * Every bound shortcut for the shortcuts overlay, grouped: Playback, Seeking, Volume, Display, Chapters, then custom
 * groups in the order they first appear. A custom action whose `group` names a built-in group joins it.
 * Unbound actions and empty groups are left out. Titles, descriptions and key names come from `strings`.
 */
export function getShortcutsOverlayGroups (
	keyboard: ResolvedKeyboard,
	platform: KeyboardPlatform,
	strings: VideoPlayerStrings = DEFAULT_STRINGS
): ShortcutsOverlayGroup[] {
	const groups = new Map<string, ShortcutsOverlayItem[]>()
	const add = ( title: string, item: ShortcutsOverlayItem ) => {
		if ( item.keys.length === 0 ) return
		const items = groups.get( title ) ?? []
		items.push( item )
		groups.set( title, items )
	}

	for ( const { title, actions } of BUILT_IN_GROUPS ) {
		for ( const [action, description] of Object.entries( actions ) ) {
			add( strings[title], { action, description: strings[description], keys: labelsOf( keyboard.bindings[action as KeyboardAction], platform, strings ) } )
		}
	}
	for ( const { name, label, group, bindings } of keyboard.actions ) {
		add( customGroupTitle( group, strings ), { action: name, description: label, keys: labelsOf( bindings, platform, strings ) } )
	}

	return [...groups].map( ( [title, items] ) => ( { title, items } ) )
}
