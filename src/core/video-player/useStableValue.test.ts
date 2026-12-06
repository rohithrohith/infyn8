import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useStableValue } from './useStableValue'

const sameIds = ( a: { id: number }[], b: { id: number }[] ) => a.length === b.length && a.every( ( item, index ) => item.id === b[index].id )

describe( 'useStableValue', () => {
	it( 'keeps the first reference while the content is equal, and takes a changed value', () => {
		const first = [{ id: 1 }]
		const { result, rerender } = renderHook( ( { value } ) => useStableValue( value, sameIds ), { initialProps: { value: first } } )

		rerender( { value: [{ id: 1 }] } )
		expect( result.current ).toBe( first )

		const changed = [{ id: 2 }]
		rerender( { value: changed } )
		expect( result.current ).toBe( changed )

		rerender( { value: [{ id: 2 }] } )
		expect( result.current ).toBe( changed )
	} )
} )
