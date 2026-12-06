import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { VideoPlayerProvider } from '../../contexts/VideoPlayerContext'
import Popper from './Popper'

describe( 'Popper', () => {
	// jsdom lays nothing out, so every rect is 0 and a 'bottom' popper sits `offset` px below the anchor.
	it( 'moves when the offset changes while it is open', () => {
		const anchorRef = createRef<HTMLButtonElement>()
		const element = ( offset: number ) => (
			<VideoPlayerProvider>
				<button ref={anchorRef}>Settings</button>
				<Popper
					label="Settings"
					isOpen
					onClose={() => {}}
					anchorRef={anchorRef}
					placement="bottom"
					offset={offset}
				>
					<p>Menu</p>
				</Popper>
			</VideoPlayerProvider>
		)
		const { rerender } = render( element( 10 ) )
		expect( screen.getByRole( 'dialog', { name: 'Settings' } ) ).toHaveStyle( { top: '10px' } )

		rerender( element( 20 ) )

		expect( screen.getByRole( 'dialog', { name: 'Settings' } ) ).toHaveStyle( { top: '20px' } )
	} )
} )
