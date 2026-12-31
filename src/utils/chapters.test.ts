import { describe, expect, it } from 'vitest'
import { findChapterAt, normalizeChapters, type TimelineChapter } from './chapters'

const chapter = ( id: string, startTime: number, endTime: number ): TimelineChapter => ( { id, title: id, startTime, endTime } )

describe( 'normalizeChapters', () => {
	it( 'sorts the chapters and fills the gaps before, between and after them', () => {
		const result = normalizeChapters( [chapter( 'b', 40, 60 ), chapter( 'a', 10, 20 )], 100 )

		expect( result.map( ( { id, startTime, endTime } ) => [id, startTime, endTime] ) ).toEqual( [
			['filler-1', 0, 10],
			['a', 10, 20],
			['filler-2', 20, 40],
			['b', 40, 60],
			['filler-3', 60, 100],
		] )
		expect( result[0].title ).toBe( 'General Chapter 1' )
	} )

	it( 'without a duration, leaves the end unfilled', () => {
		expect( normalizeChapters( [chapter( 'a', 0, 20 )] ).map( ( ch ) => ch.id ) ).toEqual( ['a'] )
	} )

	it( 'covers the whole duration with one filler when there are no chapters', () => {
		expect( normalizeChapters( [], 90 ) ).toEqual( [{ id: 'filler-1', title: 'General Chapter 1', startTime: 0, endTime: 90 }] )
		expect( normalizeChapters( [] ) ).toEqual( [] )
	} )
} )

describe( 'findChapterAt', () => {
	const chapters = [chapter( 'a', 0, 20 ), chapter( 'b', 20, 40 )]

	it( 'includes the start and excludes the end of each chapter', () => {
		expect( findChapterAt( chapters, 0 )?.id ).toBe( 'a' )
		expect( findChapterAt( chapters, 19.99 )?.id ).toBe( 'a' )
		expect( findChapterAt( chapters, 20 )?.id ).toBe( 'b' )
	} )

	it( 'finds nothing outside the chapters', () => {
		expect( findChapterAt( chapters, 40 ) ).toBeUndefined()
		expect( findChapterAt( chapters, -1 ) ).toBeUndefined()
	} )
} )
