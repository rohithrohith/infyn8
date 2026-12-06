import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Switch } from './Switch'

function Harness ( { onChange }: { onChange: ( checked: boolean ) => void } ) {
	const [checked, setChecked] = useState( false )
	return (
		<Switch
			aria-label="Cast"
			checked={checked}
			onChange={( next ) => {
				setChecked( next )
				onChange( next )
			}}
		/>
	)
}

describe( 'Switch', () => {
	it( 'is a named switch that toggles by click and by keyboard', async () => {
		const user = userEvent.setup()
		const onChange = vi.fn()
		render( <Harness onChange={onChange} /> )
		const control = screen.getByRole( 'switch', { name: 'Cast' } )
		expect( control ).toHaveAttribute( 'aria-checked', 'false' )

		await user.click( control )
		expect( control ).toHaveAttribute( 'aria-checked', 'true' )

		await user.keyboard( ' ' )
		await user.keyboard( '{Enter}' )
		expect( onChange.mock.calls ).toEqual( [[true], [false], [true]] )
	} )
} )
