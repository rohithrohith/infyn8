import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installCanvasStubs, type CanvasStubs } from '../../../src/test/canvas'
import { completeSeeks, dispatchMediaEvent, installMediaStubs, setMediaState } from '../../../src/test/media'
import { Playground } from './Playground'

const savedConfig = () => JSON.parse( localStorage.getItem( 'infyn8-qa-playground' ) ?? '{}' ) as Record<string, unknown>

const video = () => document.querySelector( 'video' )!

const renderPlayground = ( colorMode: 'light' | 'dark' = 'light' ) => render( <Playground colorMode={colorMode} /> )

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

		rerender( <Playground colorMode="dark" /> )
		expect( container.querySelector( '.pg' ) ).toHaveAttribute( 'data-pg-theme', 'dark' )
	} )

	it( 'credits every bundled film with its licence, whichever source plays', async () => {
		const user = userEvent.setup()
		renderPlayground()
		await user.selectOptions( screen.getByRole( 'combobox', { name: 'Media' } ), 'Your own media' )

		expect( screen.getByText( /Sintel © 2010 Blender Foundation,/ ) ).toBeInTheDocument()
		expect( screen.getByText( /Elephants Dream © 2006 Blender Foundation \/ Netherlands Media Art Institute,/ ) ).toBeInTheDocument()
		expect( screen.getByRole( 'link', { name: 'CC BY 3.0' } ) ).toHaveAttribute( 'href', 'https://creativecommons.org/licenses/by/3.0/' )
		expect( screen.getByRole( 'link', { name: 'CC BY 2.5' } ) ).toHaveAttribute( 'href', 'https://creativecommons.org/licenses/by/2.5/' )
		expect( screen.getByRole( 'link', { name: 'credits' } ) ).toHaveAttribute( 'href', 'https://media.rohithravishankar.in/v1/LICENSE.txt' )
	} )

	it( 'plays the picked source and keeps the pick across a reload', async () => {
		const user = userEvent.setup()
		const { unmount } = renderPlayground()
		expect( video().src ).toMatch( /Elephants-Dream\/ed_1024\.mp4$/ )

		await user.selectOptions( screen.getByRole( 'combobox', { name: 'Media' } ), 'Sintel (MP4)' )
		expect( video().src ).toMatch( /Sintel\/sintel-720p\.mp4$/ )

		unmount()
		renderPlayground()
		expect( screen.getByRole( 'combobox', { name: 'Media' } ) ).toHaveValue( 'sintel-mp4' )
	} )

	it( 'loads the chapters track, and swaps it for the test chapters while Locked chapter is on', async () => {
		const user = userEvent.setup()
		renderPlayground()
		expect( document.querySelector( 'track[kind="chapters"]' ) ).toHaveAttribute( 'src', expect.stringMatching( /Elephants-Dream\/chapters\/chapters\.vtt$/ ) )

		await user.click( screen.getByRole( 'switch', { name: 'Locked chapter' } ) )
		expect( document.querySelector( 'track[kind="chapters"]' ) ).not.toBeInTheDocument()
	} )

	it( 'plays the user\'s own pasted URL or picked file', async () => {
		const user = userEvent.setup()
		const createObjectURL = vi.fn( () => 'blob:local-video' )
		const revokeObjectURL = vi.fn()
		Object.assign( URL, { createObjectURL, revokeObjectURL } )
		renderPlayground()

		await user.selectOptions( screen.getByRole( 'combobox', { name: 'Media' } ), 'Your own media' )
		expect( document.querySelector( 'video' ) ).not.toBeInTheDocument()
		expect( screen.getByText( 'Choose a file or paste a URL under Source.' ) ).toBeInTheDocument()

		await user.type( screen.getByRole( 'textbox', { name: 'Media URL' } ), 'https://example.com/clip.mp4' )
		await user.click( screen.getByRole( 'button', { name: 'Load' } ) )
		expect( video().src ).toBe( 'https://example.com/clip.mp4' )
		expect( video() ).not.toHaveAttribute( 'crossorigin' )
		expect( screen.getByText( 'Playing: https://example.com/clip.mp4' ) ).toBeInTheDocument()

		const file = new File( ['video'], 'holiday.mp4', { type: 'video/mp4' } )
		await user.upload( document.querySelector<HTMLInputElement>( 'input[type="file"]' )!, file )
		expect( createObjectURL ).toHaveBeenCalledWith( file )
		expect( video().src ).toBe( 'blob:local-video' )
		expect( screen.getByText( 'Playing: holiday.mp4' ) ).toBeInTheDocument()

		await user.click( screen.getByRole( 'button', { name: 'Load' } ) )
		expect( revokeObjectURL ).toHaveBeenCalledWith( 'blob:local-video' )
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

	it( 'opens only Source and Timeline by default and keeps an opened group open across a reload', async () => {
		const user = userEvent.setup()
		const { unmount } = renderPlayground()
		expect( screen.getByRole( 'button', { name: 'Source' } ) ).toHaveAttribute( 'aria-expanded', 'true' )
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
		expect( savedConfig().devTab ).toBe( 'media' )
		unmount()
		renderPlayground()
		expect( screen.getByRole( 'tab', { name: 'Media tools' } ) ).toHaveAttribute( 'aria-selected', 'true' )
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

describe( 'media tools tab', () => {
	let restoreMedia: () => void
	let canvas: CanvasStubs

	// The tools' own off-screen video, loaded as Elephants Dream would.
	const openTools = async ( user: ReturnType<typeof userEvent.setup> ) => {
		await user.click( screen.getByRole( 'tab', { name: 'Media tools' } ) )
		const tools = document.querySelector<HTMLVideoElement>( 'video[aria-hidden="true"]' )!
		completeSeeks( tools )
		setMediaState( tools, { duration: 653, videoWidth: 1024, videoHeight: 576, readyState: 2 } )
		dispatchMediaEvent( tools, 'loadeddata' )
		await screen.findByText( /^10:53 · 1024×576/ )
	}

	beforeEach( () => {
		localStorage.clear()
		restoreMedia = installMediaStubs()
		canvas = installCanvasStubs()
		Object.assign( URL, { createObjectURL: vi.fn( () => 'blob:generated' ), revokeObjectURL: vi.fn() } )
	} )

	afterEach( () => {
		cleanup()
		canvas.restore()
		restoreMedia()
	} )

	it( 'opens the source only once the tab is shown', async () => {
		const user = userEvent.setup()
		renderPlayground()
		expect( document.querySelectorAll( 'video' ) ).toHaveLength( 1 )

		await openTools( user )
		expect( screen.getByRole( 'button', { name: 'Capture frame' } ) ).toBeEnabled()
	} )

	it( 'captures the frame at player A\'s current time', async () => {
		const user = userEvent.setup()
		renderPlayground()
		setMediaState( video(), { currentTime: 42 } )
		await openTools( user )

		await user.click( screen.getByRole( 'button', { name: 'Capture frame' } ) )

		expect( await screen.findByRole( 'img', { name: 'Captured frame' } ) ).toBeInTheDocument()
		expect( canvas.draws.map( ( { time, width } ) => [time, width] ) ).toEqual( [[42, 480]] )
	} )

	it( 'makes a picked poster the player\'s poster', async () => {
		const user = userEvent.setup()
		renderPlayground()
		await openTools( user )

		await user.click( screen.getByRole( 'button', { name: 'Pick poster' } ) )

		expect( await screen.findByRole( 'img', { name: 'Picked poster' } ) ).toBeInTheDocument()
		await waitFor( () => expect( video() ).toHaveAttribute( 'poster', 'blob:generated' ) )
	} )

	it( 'shows why an HLS source can\'t be opened', async () => {
		localStorage.setItem( 'infyn8-qa-playground', JSON.stringify( { source: 'sintel-hls', devTab: 'media' } ) )
		renderPlayground()

		expect( await screen.findByRole( 'alert' ) ).toHaveTextContent( /^unsupported-source:/ )
		expect( screen.getByRole( 'button', { name: 'Capture frame' } ) ).toBeDisabled()
	} )
} )
