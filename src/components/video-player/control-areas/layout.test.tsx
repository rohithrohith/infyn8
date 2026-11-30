import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installMediaStubs } from '../../../test/media'
import { configurePlayer } from '../../../core/playerConfig'
import type { LogEntry } from '../../../shared/logger'
import { DEFAULT_LAYOUT, VideoPlayer, type VideoPlayerLayout, type VideoPlayerProps } from '../../../video-player'

// jsdom has no layout, so the controls' measured width is whatever this returns. It has no\r
// picture-in-picture either, so that button hides itself in every test here.
const setPlayerWidth = ( width: number ) =>
	vi.spyOn( HTMLElement.prototype, 'getBoundingClientRect' ).mockReturnValue( { width, left: 0 } as DOMRect )

const renderPlayer = ( props: Partial<VideoPlayerProps> = {} ) => render( <VideoPlayer src="video.mp4" {...props} /> )

const groupLabels = ( container: HTMLElement, selector: string ) => {
	const group = container.querySelector<HTMLElement>( selector )
	if ( !group ) return null
	return within( group ).queryAllByRole( 'button' ).map( ( button ) => button.getAttribute( 'aria-label' ) )
}

const leftLabels = ( container: HTMLElement ) => groupLabels( container, '.infyn8__controls--left' )
const rightLabels = ( container: HTMLElement ) => groupLabels( container, '.infyn8__controls--right' )
const topRightLabels = ( container: HTMLElement ) => groupLabels( container, '.infyn8__top-right-controls' )

describe( 'VideoPlayer layout', () => {
	let restoreMedia: () => void

	beforeEach( () => {
		restoreMedia = installMediaStubs()
	} )

	afterEach( () => {
		// Unmount first: the player detaches its media listeners on unmount.
		cleanup()
		vi.restoreAllMocks()
		restoreMedia()
	} )

	describe( 'on a wide player', () => {
		beforeEach( () => {
			setPlayerWidth( 1000 )
		} )

		it( 'renders the built-in controls by default, with nothing in the top-right row', () => {
			const { container } = renderPlayer()

			expect( leftLabels( container ) ).toEqual( ['Play', 'Mute', 'Time 00:00 of 00:00'] )
			expect( rightLabels( container ) ).toEqual( ['Playback speed', 'Settings', 'Enter fullscreen'] )
			expect( topRightLabels( container ) ).toBeNull()
		} )

		it( 'renders a group in the order it lists its controls', () => {
			const { container } = renderPlayer( { layout: { controlsBar: { right: ['fullscreen', ['settings', 'playbackRate']] } } } )

			expect( rightLabels( container ) ).toEqual( ['Enter fullscreen', 'Settings', 'Playback speed'] )
		} )

		it( 'leaves out the controls a group doesn\'t list', () => {
			const { container } = renderPlayer( { layout: { controlsBar: { left: ['play'], right: [] } } } )

			expect( leftLabels( container ) ).toEqual( ['Play'] )
			expect( rightLabels( container ) ).toEqual( [] )
			expect( screen.queryByRole( 'button', { name: 'Mute' } ) ).toBeNull()
		} )

		it( 'renders a custom element where it is listed, working like any other button', async () => {
			const onShare = vi.fn()
			const layout: VideoPlayerLayout = {
				controlsBar: { right: [<button key="share" aria-label="Share" onClick={onShare} />, 'fullscreen'] },
			}
			const { container } = renderPlayer( { layout } )

			expect( rightLabels( container ) ).toEqual( ['Share', 'Enter fullscreen'] )
			await userEvent.click( screen.getByRole( 'button', { name: 'Share' } ) )
			expect( onShare ).toHaveBeenCalledOnce()
		} )

		it( 'renders controls in the top bar once it lists some', () => {
			const { container } = renderPlayer( { layout: { controlsBarTop: { left: ['settings'] } } } )

			expect( groupLabels( container, '.infyn8__controls-top--left' ) ).toEqual( ['Settings'] )
		} )

		it( 'hides a disabled region and everything in it', () => {
			renderPlayer( { layout: { controlsBar: { enabled: false }, timeline: { enabled: false }, interactionArea: { enabled: false } } } )

			expect( screen.queryByRole( 'button', { name: 'Play' } ) ).toBeNull()
			expect( screen.queryByRole( 'button', { name: 'Play video' } ) ).toBeNull()
			expect( screen.queryByRole( 'slider', { name: /seek/i } ) ).toBeNull()
		} )

		it( 'applies a configurePlayer() layout, with the prop layered over it', () => {
			configurePlayer( { layout: { controlsBar: { left: ['play'], right: ['settings'] } } } )
			try {
				const { container } = renderPlayer( { layout: { controlsBar: { right: ['fullscreen'] } } } )

				expect( leftLabels( container ) ).toEqual( ['Play'] )
				expect( rightLabels( container ) ).toEqual( ['Enter fullscreen'] )
			} finally {
				// A full layer drops everything configured before it.
				configurePlayer( { layout: DEFAULT_LAYOUT } )
			}
		} )

		it( 'warns once about unknown controls and keyless custom elements, and skips the unknown ones', () => {
			const handler = vi.fn<( entry: LogEntry ) => void>()
			const layout: VideoPlayerLayout = { controlsBar: { right: ['rewind' as never, <button aria-label="Share" />] } }
			const { container, rerender } = renderPlayer( { layout, logger: { handler } } )
			rerender( <VideoPlayer src="video.mp4" layout={layout} logger={{ handler }} /> )

			expect( rightLabels( container ) ).toEqual( ['Share'] )
			expect( handler.mock.calls.map( ( [entry] ) => [entry.level, entry.scope, entry.message] ) ).toEqual( [
				['warn', 'video-player:layout', expect.stringContaining( 'Unknown control "rewind"' )],
				['warn', 'video-player:layout', expect.stringContaining( 'has no key' )],
			] )
		} )
	} )

	describe( 'on a narrow player', () => {
		beforeEach( () => {
			setPlayerWidth( 400 )
		} )

		it( 'moves picture-in-picture and playback speed to the top-right row by default', () => {
			const { container } = renderPlayer()

			expect( rightLabels( container ) ).toEqual( ['Settings', 'Enter fullscreen'] )
			expect( topRightLabels( container ) ).toEqual( ['Playback speed'] )
		} )

		it( 'uses the narrow overrides below a custom breakpoint only', () => {
			const layout: VideoPlayerLayout = { narrow: { breakpoint: 300, controlsBar: { right: ['fullscreen'] } } }
			const { container } = renderPlayer( { layout } )

			// 400px is wide for this player.
			expect( rightLabels( container ) ).toEqual( ['Playback speed', 'Settings', 'Enter fullscreen'] )
			expect( topRightLabels( container ) ).toBeNull()
		} )

		it( 'uses a layer\'s narrow overrides, falling back to its wide groups', () => {
			const layout: VideoPlayerLayout = {
				controlsBar: { left: ['play', 'volume'], right: ['settings', 'fullscreen'] },
				narrow: { controlsBar: { left: ['play'] } },
			}
			const { container } = renderPlayer( { layout } )

			expect( leftLabels( container ) ).toEqual( ['Play'] )
			// The right group was set without a narrow override, so nothing moves to the top-right row.
			expect( rightLabels( container ) ).toEqual( ['Settings', 'Enter fullscreen'] )
			expect( topRightLabels( container ) ).toBeNull()
		} )
	} )
} )
