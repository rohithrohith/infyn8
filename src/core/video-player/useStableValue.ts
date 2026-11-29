import { useRef } from 'react'

/** Returns the previous reference while `isEqual` says the content hasn't changed, so inline props don't re-run effects. */
export function useStableValue<T> ( value: T, isEqual: ( a: T, b: T ) => boolean ): T {
    const ref = useRef( value )
    if ( ref.current !== value && !isEqual( ref.current, value ) ) ref.current = value
    return ref.current
}
