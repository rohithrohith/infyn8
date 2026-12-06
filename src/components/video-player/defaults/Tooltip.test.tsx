import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VideoPlayerProvider } from '../../../contexts/VideoPlayerContext'
import type { TooltipPlacement } from '../../../video-player/components'
import Tooltip from './Tooltip'

const renderTooltip = ( placement: TooltipPlacement ) => {
	const element = ( next: TooltipPlacement ) => (
		<VideoPlayerProvider>
			<Tooltip label="Play" shortcut={null} placement={next}><button>Play</button></Tooltip>
		</VideoPlayerProvider>
	)
	const { rerender } = render( element( placement ) )
	return { rerenderWith: ( next: TooltipPlacement ) => rerender( element( next ) ) }
}

describe( 'Tooltip', () => {
	beforeEach( () => {
		vi.useFakeTimers()
	} )

	afterEach( () => {
		vi.useRealTimers()
	} )

	// jsdom lays nothing out, so every rect is 0: 'top' puts the tooltip 8px above (-8), 'bottom' 8px below (8).
	it( 'moves to the new placement while it is shown', () => {
		const { rerenderWith } = renderTooltip( 'top' )
		fireEvent.focus( screen.getByRole( 'button', { name: 'Play' } ) )
		act( () => vi.advanceTimersByTime( 500 ) )
		expect( screen.getByRole( 'tooltip' ) ).toHaveStyle( { top: '-8px' } )

		rerenderWith( 'bottom' )

		expect( screen.getByRole( 'tooltip' ) ).toHaveStyle( { top: '8px' } )
	} )
} )
