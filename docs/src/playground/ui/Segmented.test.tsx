import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Segmented } from './Segmented'

const MODES = ['focus', 'hover', 'global', 'off'] as const

function Harness ( { onChange }: { onChange: ( value: string ) => void } ) {
	const [value, setValue] = useState<typeof MODES[number]>( 'focus' )
	return (
		<Segmented
			aria-label="Keyboard"
			value={value}
			options={MODES}
			onChange={( next ) => {
				setValue( next )
				onChange( next )
			}}
		/>
	)
}

describe( 'Segmented', () => {
	it( 'is a radio group with a single tab stop on the selected option', () => {
		render( <Harness onChange={vi.fn()} /> )

		expect( screen.getByRole( 'radiogroup', { name: 'Keyboard' } ) ).toBeInTheDocument()
		expect( screen.getByRole( 'radio', { name: 'focus' } ) ).toHaveAttribute( 'aria-checked', 'true' )
		expect( screen.getByRole( 'radio', { name: 'focus' } ) ).toHaveAttribute( 'tabindex', '0' )
		expect( screen.getByRole( 'radio', { name: 'hover' } ) ).toHaveAttribute( 'tabindex', '-1' )
	} )

	it( 'moves and selects with the arrow keys, wrapping at the ends, and Home / End', async () => {
		const user = userEvent.setup()
		const onChange = vi.fn()
		render( <Harness onChange={onChange} /> )

		await user.tab()
		await user.keyboard( '{ArrowRight}' )
		expect( screen.getByRole( 'radio', { name: 'hover' } ) ).toHaveFocus()
		expect( screen.getByRole( 'radio', { name: 'hover' } ) ).toHaveAttribute( 'aria-checked', 'true' )

		await user.keyboard( '{ArrowLeft}{ArrowLeft}' )
		expect( screen.getByRole( 'radio', { name: 'off' } ) ).toHaveFocus()

		await user.keyboard( '{Home}' )
		await user.keyboard( '{End}' )
		expect( onChange.mock.calls ).toEqual( [['hover'], ['focus'], ['off'], ['focus'], ['off']] )
	} )

	it( 'selects an option on click', async () => {
		const user = userEvent.setup()
		const onChange = vi.fn()
		render( <Harness onChange={onChange} /> )

		await user.click( screen.getByRole( 'radio', { name: 'global' } ) )
		expect( onChange ).toHaveBeenCalledWith( 'global' )
		expect( screen.getByRole( 'radio', { name: 'global' } ) ).toHaveAttribute( 'aria-checked', 'true' )
	} )
} )
