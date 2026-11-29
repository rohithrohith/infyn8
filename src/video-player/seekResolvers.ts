import type { Logger } from '../shared/logger'
import type { VideoPlayerStoreState } from '../types/video-player/player.types'
import { _resolveChapterSeekTarget } from '../utilities/video-player/helpers'
import type { SeekSource } from './events'

/** A seek as requested, before any resolver has redirected it. Times are in seconds. */
export interface SeekRequest {
	from: number
	to: number
	source: SeekSource
}

/**
 * A seeking policy. `resolve` returns the time to seek to instead, or `undefined` to leave the
 * request to the next resolver. The first resolver that returns a time decides the target.
 */
export interface SeekResolver {
	name: string
	resolve ( request: SeekRequest, state: VideoPlayerStoreState ): number | undefined
}

export interface SeekResolution {
	to: number
	/** The `name` of the resolver that redirected the seek, or `null` when none did. */
	resolvedBy: string | null
}

/** With `seekingforward: false`, timeline scrubbing cannot pass the furthest point watched. */
export const forwardSeekRestriction: SeekResolver = {
	name: 'forward-seek-restriction',
	resolve: ( { to, source }, { options, maxTimeWatched } ) => {
		if ( source !== 'timeline' || options?.seekingforward !== false || to <= maxTimeWatched ) return undefined
		return maxTimeWatched
	},
}

/** A seek into a `playable: false` chapter lands shortly before the run of unplayable chapters instead. */
export const unplayableChapterSkip: SeekResolver = {
	name: 'unplayable-chapter-skip',
	resolve: ( { to }, { timelineChapters } ) => {
		const target = _resolveChapterSeekTarget( timelineChapters ?? [], to )
		return target === to ? undefined : target
	},
}

export const DEFAULT_SEEK_RESOLVERS: readonly SeekResolver[] = [forwardSeekRestriction, unplayableChapterSkip]

const formatTime = ( time: number ) => time.toFixed( 2 )

/** Runs `resolvers` in order. With `log`, each one consulted is logged at debug level, except during timeline scrubbing. */
export function resolveSeekTarget ( resolvers: readonly SeekResolver[], request: SeekRequest, state: VideoPlayerStoreState, log?: Logger ): SeekResolution {
	// Scrubbing resolves on every pointer move, which would flood the log.
	const debug = request.source === 'timeline' ? undefined : log

	for ( const resolver of resolvers ) {
		const to = resolver.resolve( request, state )
		debug?.debug( `${resolver.name} (${request.source}): from ${formatTime( request.from )}, requestedTo ${formatTime( request.to )} → ${to === undefined ? 'pass' : formatTime( to )}` )
		if ( to !== undefined ) return { to, resolvedBy: resolver.name }
	}
	return { to: request.to, resolvedBy: null }
}
