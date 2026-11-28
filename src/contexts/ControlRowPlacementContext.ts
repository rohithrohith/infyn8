import { createContext, useContext } from 'react'
import type { ControlPosition } from '../types/video-player/components.types'

// The same control can render in the bottom bar or the top-right row, so it reads which
// row it's in to open its tooltip/menu away from the player's nearest edge.
export const ControlRowPlacementContext = createContext<ControlPosition>( 'bottom' )

export const useControlRowPlacement = () => useContext( ControlRowPlacementContext )
