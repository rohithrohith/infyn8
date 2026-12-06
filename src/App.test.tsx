import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installMediaStubs } from './test/media'
import App from './App'

const savedConfig = () => JSON.parse( localStorage.getItem( 'infyn8-qa-playground' ) ?? '{}' ) as Record<string, unknown>

describe( 'playground shell', () => {
	let restoreMedia: () => void

	beforeEach( () => {
		localStorage.clear()
		restoreMedia = installMediaStubs()
	} )

	afterEach( () => {
		cleanup()
		restoreMedia()
	} )

	it( 'cycles the theme system → light → dark → system and keeps it across a reload', async () => {
		const user = userEvent.setup()
		const { container, unmount } = render( <App /> )
		const shell = container.querySelector( '.pg' )

		await user.click( screen.getByRole( 'button', { name: 'Theme: system' } ) )
		expect( shell ).toHaveAttribute( 'data-pg-theme', 'light' )

		await user.click( screen.getByRole( 'button', { name: 'Theme: light' } ) )
		expect( shell ).toHaveAttribute( 'data-pg-theme', 'dark' )
		expect( savedConfig().theme ).toBe( 'dark' )

		unmount()
		render( <App /> )
		await user.click( screen.getByRole( 'button', { name: 'Theme: dark' } ) )
		expect( screen.getByRole( 'button', { name: 'Theme: system' } ) ).toBeInTheDocument()
	} )

	it( 'shows the text logo that matches the resolved theme', async () => {
		const user = userEvent.setup()
		localStorage.setItem( 'infyn8-qa-playground', JSON.stringify( { theme: 'light' } ) )
		render( <App /> )
		expect( screen.getByRole( 'img', { name: 'infyn8' } ) ).toHaveAttribute( 'src', '/brand/light-text-logo.svg' )

		await user.click( screen.getByRole( 'button', { name: 'Theme: light' } ) )
		expect( screen.getByRole( 'img', { name: 'infyn8' } ) ).toHaveAttribute( 'src', '/brand/dark-text-logo.svg' )
		expect( screen.getByRole( 'link', { name: 'infyn8' } ) ).toBeInTheDocument()
	} )

	it( 'labels the players only when two are shown', async () => {
		const user = userEvent.setup()
		render( <App /> )
		expect( screen.queryByText( 'Player A' ) ).not.toBeInTheDocument()

		await user.click( screen.getByRole( 'checkbox', { name: 'Two players' } ) )
		expect( screen.getByText( 'Player A' ) ).toBeInTheDocument()
		expect( screen.getByText( 'Player B' ) ).toBeInTheDocument()
	} )
} )
