import { createContext, useContext } from 'react'

// The same control can render in the bottom bar or the top-right row, so it reads which
// row it's in to open its tooltip/menu away from the player's nearest edge.
export const ControlRowPlacementContext = createContext<'bottom' | 'top'>( 'bottom' )

export const useControlRowPlacement = () => useContext( ControlRowPlacementContext )
