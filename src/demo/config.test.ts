import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, loadConfig, toPlayerProps } from './config'
import { createSource } from './sources'

describe( 'loadConfig', () => {
	beforeEach( () => localStorage.clear() )

	it( 'loads a config saved before the newer keys existed with their defaults', () => {
		localStorage.setItem( 'infyn8-qa-playground', JSON.stringify( { sideBySide: true } ) )

		expect( loadConfig() ).toMatchObject( {
			sideBySide: true,
			timelineEvents: true,
			openGroups: DEFAULT_CONFIG.openGroups,
		} )
	} )

	it( 'loads a config with the removed theme and source keys and drops them', () => {
		localStorage.setItem( 'infyn8-qa-playground', JSON.stringify( { theme: 'dark', source: 'hls', hindi: true } ) )

		const config = loadConfig()
		expect( config ).toMatchObject( { hindi: true, controls: true } )
		expect( config ).not.toHaveProperty( 'theme' )
		expect( config ).not.toHaveProperty( 'source' )
	} )
} )

describe( 'toPlayerProps', () => {
	it( 'passes the timeline events only while timelineEvents is on', () => {
		const source = createSource( '/' )

		expect( toPlayerProps( DEFAULT_CONFIG, source ).timelineData ).toHaveProperty( 'events', source.events )
		expect( toPlayerProps( { ...DEFAULT_CONFIG, timelineEvents: false }, source ).timelineData ).not.toHaveProperty( 'events' )
	} )
} )

describe( 'createSource', () => {
	it( 'builds every media URL under the base URL', () => {
		const source = createSource( '/infyn8/' )
		const urls = [source.src, source.poster, source.preview.src, ...source.tracks.map( ( track ) => track.src )]

		expect( source.src ).toBe( '/infyn8/test-files/video/Elephants Dream/ed_1024.mp4' )
		expect( source.poster ).toBe( '/infyn8/test-files/video/Elephants Dream/poster.jpg' )
		for ( const url of urls ) expect( url ).toMatch( /^\/infyn8\/test-files\// )
		expect( createSource( '/' ).src ).toBe( '/test-files/video/Elephants Dream/ed_1024.mp4' )
	} )
} )
