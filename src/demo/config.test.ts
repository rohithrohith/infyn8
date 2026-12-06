import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, loadConfig, toPlayerProps } from './config'
import { findPreset } from './sources'

describe( 'loadConfig', () => {
	beforeEach( () => localStorage.clear() )

	it( 'loads a config saved before the newer keys existed with their defaults', () => {
		localStorage.setItem( 'infyn8-qa-playground', JSON.stringify( { source: 'hls', sideBySide: true } ) )

		expect( loadConfig() ).toMatchObject( {
			source: 'hls',
			sideBySide: true,
			theme: 'system',
			timelineEvents: true,
			openGroups: DEFAULT_CONFIG.openGroups,
		} )
	} )
} )

describe( 'toPlayerProps', () => {
	it( 'passes the preset timeline events only while timelineEvents is on', () => {
		const events = findPreset( 'mp4' ).events

		expect( toPlayerProps( { ...DEFAULT_CONFIG, source: 'mp4' } ).timelineData ).toHaveProperty( 'events', events )
		expect( toPlayerProps( { ...DEFAULT_CONFIG, source: 'mp4', timelineEvents: false } ).timelineData ).not.toHaveProperty( 'events' )
	} )
} )
