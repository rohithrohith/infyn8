import { describe, expect, it } from 'vitest'
import { isStructurallyEqual } from './equal'

describe( 'isStructurallyEqual', () => {
	it( 'treats nested arrays and objects with the same content as equal', () => {
		const make = () => ( { chapters: [{ title: 'Intro', startTime: 0, endTime: 30 }], events: [] } )
		expect( isStructurallyEqual( make(), make() ) ).toBe( true )
	} )

	it( 'detects a changed, added or missing value', () => {
		expect( isStructurallyEqual( [{ title: 'Intro' }], [{ title: 'Opening' }] ) ).toBe( false )
		expect( isStructurallyEqual( { a: 1 }, { a: 1, b: undefined } ) ).toBe( false )
		expect( isStructurallyEqual( [1, 2], [1] ) ).toBe( false )
	} )

	it( 'compares functions and class instances by identity', () => {
		expect( isStructurallyEqual( { f: () => 1 }, { f: () => 1 } ) ).toBe( false )
		expect( isStructurallyEqual( new Date( 0 ), new Date( 0 ) ) ).toBe( false )
	} )
} )
