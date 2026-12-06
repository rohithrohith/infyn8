import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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

		await user.click( screen.getByRole( 'button', { name: 'Debug' } ) )
		await user.click( screen.getByRole( 'switch', { name: 'Two players' } ) )
		expect( screen.getByText( 'Player A' ) ).toBeInTheDocument()
		expect( screen.getByText( 'Player B' ) ).toBeInTheDocument()
	} )

	it( 'opens only Source by default and keeps an opened group open across a reload', async () => {
		const user = userEvent.setup()
		const { unmount } = render( <App /> )
		expect( screen.getByRole( 'button', { name: 'Source' } ) ).toHaveAttribute( 'aria-expanded', 'true' )
		expect( screen.getByRole( 'button', { name: 'Debug' } ) ).toHaveAttribute( 'aria-expanded', 'false' )
		expect( screen.queryByRole( 'switch', { name: 'Two players' } ) ).not.toBeInTheDocument()

		await user.click( screen.getByRole( 'button', { name: 'Debug' } ) )
		expect( screen.getByRole( 'switch', { name: 'Two players' } ) ).toBeInTheDocument()

		unmount()
		render( <App /> )
		expect( screen.getByRole( 'button', { name: 'Debug' } ) ).toHaveAttribute( 'aria-expanded', 'true' )
		expect( screen.getByRole( 'button', { name: 'Timeline' } ) ).toHaveAttribute( 'aria-expanded', 'false' )
	} )

	it( 'switches the dev panel tabs by click and arrow keys and keeps the tab across a reload', async () => {
		const user = userEvent.setup()
		const { unmount } = render( <App /> )
		const events = screen.getByRole( 'tab', { name: 'Events' } )
		expect( events ).toHaveAttribute( 'aria-selected', 'true' )
		expect( screen.getByTestId( 'event-log' ) ).toBeVisible()

		await user.click( screen.getByRole( 'tab', { name: 'State' } ) )
		expect( screen.getByRole( 'tab', { name: 'State' } ) ).toHaveAttribute( 'aria-selected', 'true' )
		expect( screen.getByRole( 'tabpanel', { name: 'State' } ) ).toBeVisible()
		expect( screen.getByTestId( 'event-log' ) ).not.toBeVisible()

		await user.keyboard( '{ArrowLeft}' )
		expect( events ).toHaveFocus()
		expect( events ).toHaveAttribute( 'aria-selected', 'true' )

		await user.keyboard( '{End}' )
		expect( savedConfig().devTab ).toBe( 'state' )
		unmount()
		render( <App /> )
		expect( screen.getByRole( 'tab', { name: 'State' } ) ).toHaveAttribute( 'aria-selected', 'true' )
	} )

	it( 'shows the theme default accent until one is picked, and Reset only while one is set', async () => {
		const user = userEvent.setup()
		render( <App /> )
		await user.click( screen.getByRole( 'button', { name: 'Appearance' } ) )
		expect( screen.getByText( 'Theme default' ) ).toBeInTheDocument()
		expect( screen.queryByRole( 'button', { name: 'Reset' } ) ).not.toBeInTheDocument()

		fireEvent.change( screen.getByLabelText( 'Accent' ), { target: { value: '#00aa88' } } )
		expect( screen.getByText( '#00aa88' ) ).toBeInTheDocument()
		expect( savedConfig().accent ).toBe( '#00aa88' )

		await user.click( screen.getByRole( 'button', { name: 'Reset' } ) )
		expect( screen.getByText( 'Theme default' ) ).toBeInTheDocument()
		expect( screen.queryByRole( 'button', { name: 'Reset' } ) ).not.toBeInTheDocument()
		expect( savedConfig().accent ).toBe( '' )
	} )
} )
