import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installMediaStubs } from '../../../src/test/media'
import { Playground } from './Playground'

const savedConfig = () => JSON.parse( localStorage.getItem( 'infyn8-qa-playground' ) ?? '{}' ) as Record<string, unknown>

const renderPlayground = ( colorMode: 'light' | 'dark' = 'light' ) => render( <Playground colorMode={colorMode} baseUrl="/" /> )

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

	it( 'follows the colour mode the host passes in', () => {
		const { container, rerender } = renderPlayground( 'light' )
		expect( container.querySelector( '.pg' ) ).toHaveAttribute( 'data-pg-theme', 'light' )

		rerender( <Playground colorMode="dark" baseUrl="/" /> )
		expect( container.querySelector( '.pg' ) ).toHaveAttribute( 'data-pg-theme', 'dark' )
	} )

	it( 'credits Elephants Dream with a link to its licence', () => {
		renderPlayground()
		expect( screen.getByText( /Elephants Dream © 2006 Blender Foundation/ ) ).toBeInTheDocument()
		expect( screen.getByRole( 'link', { name: 'CC BY 2.5' } ) ).toHaveAttribute( 'href', 'https://creativecommons.org/licenses/by/2.5/' )
	} )

	it( 'labels the players only when two are shown', async () => {
		const user = userEvent.setup()
		renderPlayground()
		expect( screen.queryByText( 'Player A' ) ).not.toBeInTheDocument()

		await user.click( screen.getByRole( 'button', { name: 'Debug' } ) )
		await user.click( screen.getByRole( 'switch', { name: 'Two players' } ) )
		expect( screen.getByText( 'Player A' ) ).toBeInTheDocument()
		expect( screen.getByText( 'Player B' ) ).toBeInTheDocument()
	} )

	it( 'opens only Timeline by default and keeps an opened group open across a reload', async () => {
		const user = userEvent.setup()
		const { unmount } = renderPlayground()
		expect( screen.getByRole( 'button', { name: 'Timeline' } ) ).toHaveAttribute( 'aria-expanded', 'true' )
		expect( screen.getByRole( 'button', { name: 'Debug' } ) ).toHaveAttribute( 'aria-expanded', 'false' )
		expect( screen.queryByRole( 'switch', { name: 'Two players' } ) ).not.toBeInTheDocument()

		await user.click( screen.getByRole( 'button', { name: 'Debug' } ) )
		expect( screen.getByRole( 'switch', { name: 'Two players' } ) ).toBeInTheDocument()

		unmount()
		renderPlayground()
		expect( screen.getByRole( 'button', { name: 'Debug' } ) ).toHaveAttribute( 'aria-expanded', 'true' )
		expect( screen.getByRole( 'button', { name: 'Appearance' } ) ).toHaveAttribute( 'aria-expanded', 'false' )
	} )

	it( 'switches the dev panel tabs by click and arrow keys and keeps the tab across a reload', async () => {
		const user = userEvent.setup()
		const { unmount } = renderPlayground()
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
		renderPlayground()
		expect( screen.getByRole( 'tab', { name: 'State' } ) ).toHaveAttribute( 'aria-selected', 'true' )
	} )

	it( 'shows the theme default accent until one is picked, and Reset only while one is set', async () => {
		const user = userEvent.setup()
		renderPlayground()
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
