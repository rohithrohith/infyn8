import { describe, expect, it } from 'vitest'
import { createLogger } from '../../shared/logger'
import { getShortcutsOverlayGroups } from './overlay'
import { DEFAULT_STRINGS } from '../strings'
import { resolveKeyboardOptions } from './resolve'
import type { KeyboardLayer } from './types'

const resolve = ( ...layers: KeyboardLayer[] ) => resolveKeyboardOptions( layers, createLogger( () => ( { level: 'silent' } ) ) )
const handler = () => {}

describe( 'getShortcutsOverlayGroups', () => {
	it( 'groups every built-in action in order, with one label per binding', () => {
		const groups = getShortcutsOverlayGroups( resolve(), 'other' )

		expect( groups.map( ( g ) => g.title ) ).toEqual( ['Playback', 'Seeking', 'Volume', 'Display', 'Chapters'] )
		expect( groups.flatMap( ( g ) => g.items ) ).toHaveLength( 19 )
		expect( groups[0].items[0] ).toEqual( { action: 'togglePlay', description: 'Play / pause', keys: ['Space', 'K'] } )
		expect( groups[4].items[0].keys ).toEqual( ['Shift+→'] )
	} )

	it( 'leaves out unbound actions and groups left empty', () => {
		const groups = getShortcutsOverlayGroups( resolve( { bindings: { nextChapter: null, prevChapter: null, showShortcuts: null } } ), 'other' )

		expect( groups.map( ( g ) => g.title ) ).not.toContain( 'Chapters' )
		expect( groups.flatMap( ( g ) => g.items ).map( ( i ) => i.action ) ).not.toContain( 'showShortcuts' )
	} )

	it( 'lists custom actions under their group, joining a built-in group of the same name', () => {
		const groups = getShortcutsOverlayGroups( resolve( {
			actions: {
				bookmark: { keys: 'b', handler, label: 'Bookmark' },
				loop: { keys: 'Shift+l', handler, label: 'Loop', group: 'Playback' },
			},
		} ), 'mac' )

		expect( groups.find( ( g ) => g.title === 'Playback' )?.items.at( -1 ) ).toEqual( { action: 'loop', description: 'Loop', keys: ['⇧L'] } )
		expect( groups.at( -1 ) ).toEqual( { title: 'Custom', items: [{ action: 'bookmark', description: 'Bookmark', keys: ['B'] }] } )
	} )

	it( 'takes titles, descriptions and key names from the given strings', () => {
		const strings = { ...DEFAULT_STRINGS, shortcutsGroupPlayback: 'प्लेबैक', shortcutTogglePlay: 'चलाएँ / रोकें', keySpace: 'स्पेस', shortcutsGroupCustom: 'अन्य' }
		const groups = getShortcutsOverlayGroups( resolve( {
			actions: {
				bookmark: { keys: 'b', handler, label: 'बुकमार्क' },
				loop: { keys: 'l', handler, label: 'लूप', group: 'Playback' },
			},
		} ), 'other', strings )

		expect( groups[0].title ).toBe( 'प्लेबैक' )
		expect( groups[0].items[0] ).toEqual( { action: 'togglePlay', description: 'चलाएँ / रोकें', keys: ['स्पेस', 'K'] } )
		// The English group name still joins the built-in group once it is translated.
		expect( groups[0].items.at( -1 )?.action ).toBe( 'loop' )
		expect( groups.at( -1 )?.title ).toBe( 'अन्य' )
	} )
} )
