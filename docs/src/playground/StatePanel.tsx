import { createPortal } from 'react-dom'
import { useVideoPlayerState, type VideoPlayerState } from '@infyn8/react/video-player'

// Rounds times so the panel doesn't churn on sub-second noise in the JSON.
const toJson = ( state: Readonly<VideoPlayerState> ) =>
	JSON.stringify( state, ( _key, value: unknown ) => typeof value === 'number' ? Math.round( value * 10 ) / 10 : value, 2 )

/**
 * Renders inside the player (through `panel`), as `useVideoPlayerState` needs, and portals the output
 * into the page's state panel. Selecting a string means it re-renders only when the rounded state changes.
 */
export function StatePanel ( { host }: { host: HTMLElement | null } ) {
	const json = useVideoPlayerState( toJson )
	if ( !host ) return null
	return createPortal( <pre className="pg-state">{json}</pre>, host )
}
