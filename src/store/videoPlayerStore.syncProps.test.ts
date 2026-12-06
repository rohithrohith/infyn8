import { afterEach, describe, expect, it } from 'vitest'
import { configurePlayer, getPlayerConfig } from '../core/playerConfig'
import { createVideoPlayerStore } from './videoPlayerStore'

describe( 'video player syncProps', () => {
	afterEach( () => {
		configurePlayer( { seekStep: undefined, options: { volume: true }, preview: undefined } )
	} )

	it( 'layers props over configurePlayer() over the built-ins', () => {
		configurePlayer( { seekStep: 5, options: { volume: false } } )
		const store = createVideoPlayerStore()

		store.getState().actions.syncProps( getPlayerConfig(), { seekStep: 30 } )

		expect( store.getState().seekStep ).toBe( 30 )
		expect( store.getState().options ).toMatchObject( { volume: false, seeking: true } )
	} )

	it( 'falls back to the config when a prop is removed, and keeps falsy props', () => {
		configurePlayer( { seekStep: 5 } )
		const store = createVideoPlayerStore()
		const { syncProps } = store.getState().actions

		syncProps( getPlayerConfig(), { seekStep: 0, options: { volume: false } } )
		expect( store.getState().seekStep ).toBe( 0 )

		syncProps( getPlayerConfig(), {} )
		expect( store.getState().seekStep ).toBe( 5 )
		expect( store.getState().options.volume ).toBe( true )
	} )

	it( 'layers the preview prop over the configured preview, field by field', () => {
		configurePlayer( { preview: { variant: 'spritesheet', src: 'config.jpg', columns: 10 } } )
		const store = createVideoPlayerStore()
		const { syncProps } = store.getState().actions

		syncProps( getPlayerConfig(), { preview: { src: 'prop.jpg' } } )
		expect( store.getState().previewConfig ).toEqual( { variant: 'spritesheet', src: 'prop.jpg', columns: 10 } )

		syncProps( getPlayerConfig(), {} )
		expect( store.getState().previewConfig ).toEqual( { variant: 'spritesheet', src: 'config.jpg', columns: 10 } )
	} )

	it( 'keeps the previous reference for values that did not change', () => {
		const store = createVideoPlayerStore()
		const { syncProps } = store.getState().actions
		syncProps( getPlayerConfig(), { options: { volume: false } } )
		const { options, classes } = store.getState()

		syncProps( getPlayerConfig(), { options: { volume: false }, seekStep: 20 } )

		expect( store.getState().options ).toBe( options )
		expect( store.getState().classes ).toBe( classes )
	} )

	it( 'reset re-applies the current config with the last props', () => {
		const store = createVideoPlayerStore()
		store.getState().actions.syncProps( getPlayerConfig(), { options: { seeking: false } } )
		configurePlayer( { seekStep: 15 } )

		store.getState().actions.reset()

		expect( store.getState().seekStep ).toBe( 15 )
		expect( store.getState().options.seeking ).toBe( false )
	} )
} )
