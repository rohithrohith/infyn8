import { beforeEach, describe, expect, it } from 'vitest'
import { loadConfig } from './config'

describe( 'loadConfig', () => {
	beforeEach( () => localStorage.clear() )

	it( 'loads a config saved before `theme` existed with the system theme', () => {
		localStorage.setItem( 'infyn8-qa-playground', JSON.stringify( { source: 'hls', sideBySide: true } ) )

		expect( loadConfig() ).toMatchObject( { source: 'hls', sideBySide: true, theme: 'system' } )
	} )
} )
