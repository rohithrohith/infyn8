import { createElement } from 'react'
import { describe, expect, it } from 'vitest'
import { DEFAULT_LAYOUT, findLayoutProblems, layerLayouts, layoutGroupsAt, type VideoPlayerLayout } from './layout'

const resolve = ( ...layers: VideoPlayerLayout[] ) => layers.reduce<VideoPlayerLayout>( layerLayouts, DEFAULT_LAYOUT )

describe( 'layerLayouts', () => {
	it( 'merges enabled flags per region and replaces groups', () => {
		const layout = resolve( { controlsBar: { enabled: false } }, { controlsBar: { right: ['fullscreen'] } } )

		expect( layout.controlsBar ).toEqual( {
			enabled: false,
			left: DEFAULT_LAYOUT.controlsBar?.left,
			right: ['fullscreen'],
		} )
	} )

	it( 'keeps the built-in narrow groups while no layer sets a group', () => {
		const narrow = layoutGroupsAt( resolve( { timeline: { enabled: false } } ), true )

		expect( narrow.controlsBar.right ).toEqual( [['captions', 'settings', 'fullscreen']] )
		expect( narrow.topRight.controls ).toEqual( [['pip', 'playbackRate', 'cast']] )
	} )

	it( 'applies a group at every width when its layer sets no narrow override', () => {
		const narrow = layoutGroupsAt( resolve( { controlsBar: { left: ['play', 'seekBackward'] } } ), true )

		expect( narrow.controlsBar.left ).toEqual( ['play', 'seekBackward'] )
		// Untouched groups keep the built-in narrow layout.
		expect( narrow.topRight.controls ).toEqual( [['pip', 'playbackRate', 'cast']] )
	} )

	it( 'treats the right group and the top-right row as one, so moved controls do not reappear', () => {
		const narrow = layoutGroupsAt( resolve( { controlsBar: { right: ['fullscreen'] } } ), true )

		expect( narrow.controlsBar.right ).toEqual( ['fullscreen'] )
		expect( narrow.topRight.controls ).toEqual( [] )
	} )

	it( 'uses a layer\'s narrow override over its own group', () => {
		const layout = resolve( { controlsBar: { left: ['play', 'time'] }, narrow: { breakpoint: 400, controlsBar: { left: ['play'] } } } )

		expect( layoutGroupsAt( layout, false ).controlsBar.left ).toEqual( ['play', 'time'] )
		expect( layoutGroupsAt( layout, true ).controlsBar.left ).toEqual( ['play'] )
		expect( layout.narrow?.breakpoint ).toBe( 400 )
	} )

	it( 'composes like separate layers, so repeated configurePlayer() calls match a config plus a prop', () => {
		const config: VideoPlayerLayout = { controlsBar: { right: ['settings'] }, narrow: { topRight: { controls: ['pip'] } } }
		const prop: VideoPlayerLayout = { controlsBar: { left: ['play'] } }

		expect( resolve( layerLayouts( config, prop ) ) ).toEqual( resolve( config, prop ) )
	} )
} )

describe( 'findLayoutProblems', () => {
	it( 'reports unknown controls and keyless custom elements, wherever they are', () => {
		const problems = findLayoutProblems( {
			controlsBar: { left: ['play', 'rewind' as never, [createElement( 'button' )]] },
			narrow: { topRight: { controls: [createElement( 'button', { key: 'share' } )] } },
		} )

		expect( problems ).toEqual( [
			expect.stringContaining( 'Unknown control "rewind" in layout.controlsBar.left' ),
			expect.stringContaining( 'A custom control in layout.controlsBar.left has no key' ),
		] )
	} )

	it( 'finds nothing wrong with the built-in layout', () => {
		expect( findLayoutProblems( DEFAULT_LAYOUT ) ).toEqual( [] )
	} )
} )
