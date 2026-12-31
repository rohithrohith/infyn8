/** A chapter passed through `timelineData`. Times are in seconds. */
export interface TimelineChapter {
	id: string
	startTime: number
	endTime: number
	title: string
	description?: string
	thumbnail?: string
	playable?: boolean
	className?: string
	pauseOnExit?: boolean
	pauseOnEnter?: boolean
}

/**
 * Sorts chapters by start time and fills the gaps between them, and before the first and after the last when
 * `duration` is given, with `General Chapter <n>` fillers (ids `filler-<n>`). With no chapters and a duration,
 * returns one filler covering the whole duration.
 */
export function normalizeChapters ( chapters: TimelineChapter[], duration?: number ): TimelineChapter[] {
	if ( !chapters || chapters.length === 0 ) {
		if ( duration && duration > 0 ) {
			return [{
				id: 'filler-1',
				title: 'General Chapter 1',
				startTime: 0,
				endTime: duration
			}]
		}
		return []
	}

	const sortedChapters = [...chapters].sort( ( a, b ) => a.startTime - b.startTime )
	const normalized: TimelineChapter[] = []

	let currentTime = 0
	let fillerCount = 1

	sortedChapters.forEach( ( chapter ) => {
		if ( chapter.startTime > currentTime ) {
			normalized.push( {
				id: `filler-${fillerCount}`,
				title: `General Chapter ${fillerCount}`,
				startTime: currentTime,
				endTime: chapter.startTime
			} )
			fillerCount = fillerCount + 1
		}
		normalized.push( chapter )
		currentTime = chapter.endTime
	} )

	if ( duration && currentTime < duration ) {
		normalized.push( {
			id: `filler-${fillerCount}`,
			title: `General Chapter ${fillerCount}`,
			startTime: currentTime,
			endTime: duration
		} )
	}

	return normalized
}

/** The chapter playing at `time`: `startTime` inclusive, `endTime` exclusive. */
export function findChapterAt ( chapters: TimelineChapter[], time: number ): TimelineChapter | undefined {
	return chapters.find( ( ch ) => time >= ch.startTime && time < ch.endTime )
}

/**
 * Where a seek to `time` should land. Inside a run of chapters with `playable: false`, that's 5 seconds before
 * the run starts (not before 0); anywhere else, `time` itself.
 */
export function getChapterSeekTarget ( chapters: TimelineChapter[], time: number ): number {
	const index = chapters.findIndex( ( ch ) => time >= ch.startTime && time < ch.endTime )

	if ( index === -1 || chapters[index].playable !== false ) {
		return time
	}

	let firstUnplayableIndex = index
	while ( chapters[firstUnplayableIndex - 1]?.playable === false ) {
		firstUnplayableIndex = firstUnplayableIndex - 1
	}

	return Math.max( 0, chapters[firstUnplayableIndex].startTime - 5 )
}
