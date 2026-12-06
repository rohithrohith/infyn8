import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { EventLog } from './EventLog'
import { createEventLog } from './eventLogStore'

const renderLog = ( types: string[] ) => {
	const log = createEventLog()
	render( <EventLog log={log} /> )
	act( () => types.forEach( ( type ) => log.push( { player: 'A', type, at: '1.0', detail: '' } ) ) )
	return within( screen.getByTestId( 'event-log' ) )
}

describe( 'EventLog', () => {
	it( 'colours each event chip by the group of its name prefix', () => {
		const log = renderLog( ['play', 'volumechange', 'seeked', 'before:seek', 'chapter:change', 'timeline:event', 'before:shortcut', 'pip:change'] )

		const groups = Object.fromEntries( log.getAllByText( /./, { selector: '.pg-chip' } ).map( ( chip ) => [chip.textContent, chip.dataset.group] ) )
		expect( groups ).toEqual( {
			'play': 'media',
			'volumechange': 'media',
			'seeked': 'seek',
			'before:seek': 'seek',
			'chapter:change': 'chapter',
			'timeline:event': 'timeline',
			'before:shortcut': 'keyboard',
			'pip:change': 'other',
		} )
	} )

	it( 'filters by any of the comma-separated name terms and updates the count', async () => {
		const user = userEvent.setup()
		const log = renderLog( ['play', 'seeking', 'seeked', 'chapter:change'] )

		await user.type( screen.getByRole( 'searchbox', { name: 'Filter events' } ), 'seek, chapter' )

		expect( log.getAllByRole( 'listitem' ).map( ( item ) => item.querySelector( '.pg-chip' )?.textContent ) ).toEqual( ['chapter:change', 'seeked', 'seeking'] )
		expect( screen.getByText( '3/4' ) ).toBeInTheDocument()
	} )
} )
