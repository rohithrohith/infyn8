import { act } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installMediaStubs } from '../../test/media'
import { configurePlayer } from '../playerConfig'
import { VideoPlayer } from '../../video-player'

describe( '<VideoPlayer> hydration', () => {
	let restoreMedia: () => void
	let root: Root | undefined

	beforeEach( () => {
		restoreMedia = installMediaStubs()
	} )

	afterEach( () => {
		act( () => root?.unmount() )
		document.body.innerHTML = ''
		restoreMedia()
		vi.restoreAllMocks()
	} )

	it( 'hydrates server markup without a mismatch, then shows the client platform\'s shortcuts', () => {
		const platform = vi.spyOn( navigator, 'platform', 'get' ).mockReturnValue( 'Win32' )
		// Config, not a prop: props reach the store in effects, config is in the first (server) render. Module state is per test file.
		configurePlayer( { keyboard: { bindings: { togglePlay: 'Mod+k' } } } )
		const element = <VideoPlayer src="video.mp4" />
		const container = document.createElement( 'div' )
		container.innerHTML = renderToString( element )
		document.body.appendChild( container )
		expect( screen.getByRole( 'button', { name: 'Play' } ) ).toHaveAttribute( 'aria-keyshortcuts', 'Control+K' )

		platform.mockReturnValue( 'MacIntel' )
		const onRecoverableError = vi.fn()
		act( () => {
			root = hydrateRoot( container, element, { onRecoverableError } )
		} )

		expect( onRecoverableError ).not.toHaveBeenCalled()
		expect( screen.getByRole( 'button', { name: 'Play' } ) ).toHaveAttribute( 'aria-keyshortcuts', 'Meta+K' )
	} )
} )
