import { useState } from 'react'

/** Returns the previous reference while `isEqual` says the content hasn't changed, so inline props don't re-run effects. */
export function useStableValue<T> ( value: T, isEqual: ( a: T, b: T ) => boolean ): T {
    // Function forms, so a function `value` is stored rather than called.
    const [stable, setStable] = useState( () => value )
    if ( stable !== value && !isEqual( stable, value ) ) {
        // Updating state while rendering: React re-renders right away, before any effect sees the old value.
        setStable( () => value )
        return value
    }
    return stable
}
