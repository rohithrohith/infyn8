import { describe, expect, it } from 'vitest'
import { layerComponents } from './components'

const Spinner = () => null
const OtherSpinner = () => null
const Tooltip = () => null

describe( 'layerComponents', () => {
	it( 'replaces per component and keeps the ones the upper layer leaves out', () => {
		expect( layerComponents( { Spinner, Tooltip }, { Spinner: OtherSpinner } ) ).toEqual( { Spinner: OtherSpinner, Tooltip } )
	} )

	it( 'an undefined entry keeps the lower one', () => {
		expect( layerComponents( { Spinner }, { Spinner: undefined } ) ).toEqual( { Spinner } )
	} )
} )
