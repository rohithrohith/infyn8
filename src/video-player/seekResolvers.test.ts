import { describe, expect, it, vi } from 'vitest'
import type { Logger } from '../shared/logger'
import type { TimelineChapter, VideoPlayerOptions, VideoPlayerStoreState } from '../types/video-player/player.types'
import type { SeekSource } from './events'
import {
	DEFAULT_SEEK_RESOLVERS,
	forwardSeekRestriction,
	resolveSeekTarget,
	unplayableChapterSkip,
	type SeekRequest,
	type SeekResolver,
} from './seekResolvers'

// The resolvers only read these fields.
const state = ( fields: { options?: VideoPlayerOptions, maxTimeWatched?: number, timelineChapters?: TimelineChapter[] } = {} ) =>
	( { options: {}, maxTimeWatched: 0, timelineChapters: [], ...fields } ) as Partial<VideoPlayerStoreState> as VideoPlayerStoreState

const request = ( to: number, source: SeekSource = 'api', from = 0 ): SeekRequest => ( { from, to, source } )

const chapter = ( id: string, startTime: number, endTime: number, playable?: boolean ): TimelineChapter =>
	( { id, title: id, startTime, endTime, playable } )

// 0-20 playable, 20-40 and 40-60 unplayable, 60-100 playable.
const CHAPTERS = [
	chapter( 'intro', 0, 20 ),
	chapter( 'locked-1', 20, 40, false ),
	chapter( 'locked-2', 40, 60, false ),
	chapter( 'outro', 60, 100, true ),
]

const RESTRICTED = { options: { seekingforward: false }, maxTimeWatched: 30 }

const fakeLogger = () => {
	const logger: Logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(), child: () => logger }
	return logger
}

describe( 'forwardSeekRestriction', () => {
	it( 'caps a timeline seek past the furthest point watched', () => {
		expect( forwardSeekRestriction.resolve( request( 50, 'timeline' ), state( RESTRICTED ) ) ).toBe( 30 )
	} )

	it.each( ['keyboard', 'button', 'api'] as const )( "ignores source '%s'", ( source ) => {
		expect( forwardSeekRestriction.resolve( request( 50, source ), state( RESTRICTED ) ) ).toBeUndefined()
	} )

	it( 'allows timeline seeks up to the furthest point watched', () => {
		expect( forwardSeekRestriction.resolve( request( 30, 'timeline' ), state( RESTRICTED ) ) ).toBeUndefined()
		expect( forwardSeekRestriction.resolve( request( 10, 'timeline' ), state( RESTRICTED ) ) ).toBeUndefined()
	} )

	it.each( [
		['seekingforward: true', { seekingforward: true }],
		['seekingforward unset', {}],
	] as const )( 'does nothing with %s', ( _, options ) => {
		expect( forwardSeekRestriction.resolve( request( 50, 'timeline' ), state( { options, maxTimeWatched: 30 } ) ) ).toBeUndefined()
	} )

	it( 'only accepts a boolean seekingforward', () => {
		// @ts-expect-error `seekingforward` has no 'disabled' state.
		const options: VideoPlayerOptions = { seekingforward: 'disabled' }

		expect( options.seekingforward ).toBe( 'disabled' )
	} )
} )

describe( 'unplayableChapterSkip', () => {
	it( 'lands 5s before a seek into an unplayable chapter', () => {
		expect( unplayableChapterSkip.resolve( request( 25 ), state( { timelineChapters: CHAPTERS } ) ) ).toBe( 15 )
	} )

	it( 'lands before the whole run of consecutive unplayable chapters', () => {
		expect( unplayableChapterSkip.resolve( request( 50 ), state( { timelineChapters: CHAPTERS } ) ) ).toBe( 15 )
	} )

	it( 'never lands before 0', () => {
		const chapters = [chapter( 'a', 0, 3 ), chapter( 'locked', 3, 10, false )]

		expect( unplayableChapterSkip.resolve( request( 5 ), state( { timelineChapters: chapters } ) ) ).toBe( 0 )
	} )

	it( 'passes seeks into playable chapters', () => {
		const chapters = state( { timelineChapters: CHAPTERS } )

		expect( unplayableChapterSkip.resolve( request( 10 ), chapters ) ).toBeUndefined()
		expect( unplayableChapterSkip.resolve( request( 70 ), chapters ) ).toBeUndefined()
	} )

	it( 'treats chapter ends as exclusive', () => {
		const chapters = state( { timelineChapters: CHAPTERS } )

		expect( unplayableChapterSkip.resolve( request( 20 ), chapters ) ).toBe( 15 )
		expect( unplayableChapterSkip.resolve( request( 60 ), chapters ) ).toBeUndefined()
	} )

	it( 'passes when there are no chapters', () => {
		expect( unplayableChapterSkip.resolve( request( 25 ), state() ) ).toBeUndefined()
		expect( unplayableChapterSkip.resolve( request( 25 ), state( { timelineChapters: undefined } ) ) ).toBeUndefined()
	} )

	it.each( ['timeline', 'keyboard', 'button', 'api'] as const )( "applies to source '%s'", ( source ) => {
		expect( unplayableChapterSkip.resolve( request( 25, source ), state( { timelineChapters: CHAPTERS } ) ) ).toBe( 15 )
	} )
} )

describe( 'resolveSeekTarget', () => {
	it( 'returns the requested time when no resolver redirects', () => {
		expect( resolveSeekTarget( DEFAULT_SEEK_RESOLVERS, request( 70 ), state( { timelineChapters: CHAPTERS } ) ) )
			.toEqual( { to: 70, resolvedBy: null } )
	} )

	it( 'reports the resolver that redirected', () => {
		expect( resolveSeekTarget( DEFAULT_SEEK_RESOLVERS, request( 25, 'keyboard' ), state( { ...RESTRICTED, timelineChapters: CHAPTERS } ) ) )
			.toEqual( { to: 15, resolvedBy: unplayableChapterSkip.name } )
	} )

	describe( 'forward restriction and unplayable chapters combined', () => {
		const combined = state( { ...RESTRICTED, timelineChapters: CHAPTERS } )

		it( 'applies the forward restriction first on the timeline', () => {
			expect( resolveSeekTarget( DEFAULT_SEEK_RESOLVERS, request( 70, 'timeline' ), combined ) )
				.toEqual( { to: 30, resolvedBy: forwardSeekRestriction.name } )
		} )

		it( 'skips unplayable chapters when the timeline seek is within the watched range', () => {
			const watchedFar = state( { options: { seekingforward: false }, maxTimeWatched: 90, timelineChapters: CHAPTERS } )

			expect( resolveSeekTarget( DEFAULT_SEEK_RESOLVERS, request( 50, 'timeline' ), watchedFar ) )
				.toEqual( { to: 15, resolvedBy: unplayableChapterSkip.name } )
		} )

		it( 'only skips unplayable chapters for other sources', () => {
			expect( resolveSeekTarget( DEFAULT_SEEK_RESOLVERS, request( 50, 'api' ), combined ) )
				.toEqual( { to: 15, resolvedBy: unplayableChapterSkip.name } )
			expect( resolveSeekTarget( DEFAULT_SEEK_RESOLVERS, request( 70, 'api' ), combined ) )
				.toEqual( { to: 70, resolvedBy: null } )
		} )
	} )

	it( 'stops at the first resolver that returns a time', () => {
		const first: SeekResolver = { name: 'first', resolve: vi.fn( () => 1 ) }
		const second: SeekResolver = { name: 'second', resolve: vi.fn( () => 2 ) }

		expect( resolveSeekTarget( [first, second], request( 50 ), state() ) ).toEqual( { to: 1, resolvedBy: 'first' } )
		expect( second.resolve ).not.toHaveBeenCalled()
	} )

	it( 'passes the request and state to each resolver', () => {
		const resolver: SeekResolver = { name: 'spy', resolve: vi.fn( () => undefined ) }
		const seek = request( 50, 'button', 10 )
		const current = state()

		resolveSeekTarget( [resolver], seek, current )

		expect( resolver.resolve ).toHaveBeenCalledWith( seek, current )
	} )

	it( 'logs each consulted resolver at debug level', () => {
		const log = fakeLogger()

		resolveSeekTarget( DEFAULT_SEEK_RESOLVERS, request( 25, 'keyboard', 5 ), state( { timelineChapters: CHAPTERS } ), log )

		expect( log.debug ).toHaveBeenCalledTimes( 2 )
		expect( log.debug ).toHaveBeenNthCalledWith( 1, 'forward-seek-restriction (keyboard): from 5.00, requestedTo 25.00 → pass' )
		expect( log.debug ).toHaveBeenNthCalledWith( 2, 'unplayable-chapter-skip (keyboard): from 5.00, requestedTo 25.00 → 15.00' )
	} )

	it( 'does not log timeline seeks', () => {
		const log = fakeLogger()

		resolveSeekTarget( DEFAULT_SEEK_RESOLVERS, request( 25, 'timeline' ), state( { timelineChapters: CHAPTERS } ), log )

		expect( log.debug ).not.toHaveBeenCalled()
	} )
} )
