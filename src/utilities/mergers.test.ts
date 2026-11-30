import { describe, expect, it } from 'vitest'
import { mergeClasses } from './mergers'

const base = {
	root: 'a',
	timeline: { root: 't', progress: 'p' },
}

describe( 'mergeClasses', () => {
	it( 'adds each layer after the default, in order, at any depth', () => {
		const merged = mergeClasses( base, { root: 'config' }, { root: 'prop', timeline: { progress: 'mine' } } )

		expect( merged ).toEqual( {
			root: 'a config prop',
			timeline: { root: 't', progress: 'p mine' },
		} )
	} )

	it( 'keeps the defaults when there are no layers, or empty ones', () => {
		expect( mergeClasses( base ) ).toEqual( base )
		expect( mergeClasses( base, undefined, null, {}, { root: '', timeline: {} } ) ).toEqual( base )
	} )

	it( 'does not repeat a class, so merging a merged tree changes nothing', () => {
		const merged = mergeClasses( base, { root: 'x  y' } )

		expect( mergeClasses( merged, { root: 'a x' } ).root ).toBe( 'a x y' )
		expect( mergeClasses( base, merged ) ).toEqual( merged )
	} )

	it( 'ignores keys the default does not have and values of the wrong shape', () => {
		const layer = { extra: 'x', root: { nested: 'y' }, timeline: 'z' } as unknown as Parameters<typeof mergeClasses<typeof base>>[1]

		expect( mergeClasses( base, layer ) ).toEqual( base )
	} )

	it( 'returns a new tree and leaves the default untouched', () => {
		const merged = mergeClasses( base, { timeline: { root: 'x' } } )

		expect( merged.timeline ).not.toBe( base.timeline )
		expect( base.timeline.root ).toBe( 't' )
	} )
} )
