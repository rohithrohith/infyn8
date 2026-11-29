const isPlainObject = ( value: unknown ): value is Record<string, unknown> => {
	if ( value === null || typeof value !== 'object' ) return false
	const proto = Object.getPrototypeOf( value )
	return proto === Object.prototype || proto === null
}

/**
 * Structural equality for plain data: primitives, arrays and plain objects, nested.
 * Anything else (functions, class instances, Dates) is compared by identity.
 */
export const isStructurallyEqual = ( a: unknown, b: unknown ): boolean => {
	if ( Object.is( a, b ) ) return true

	if ( Array.isArray( a ) && Array.isArray( b ) ) {
		return a.length === b.length && a.every( ( item, index ) => isStructurallyEqual( item, b[index] ) )
	}

	if ( isPlainObject( a ) && isPlainObject( b ) ) {
		const keys = Object.keys( a )
		return keys.length === Object.keys( b ).length
			&& keys.every( ( key ) => Object.hasOwn( b, key ) && isStructurallyEqual( a[key], b[key] ) )
	}

	return false
}
