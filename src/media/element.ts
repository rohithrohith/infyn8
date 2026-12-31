export interface BufferedRange {
	start: number
	end: number
}

/** The element's buffered time ranges, in seconds. */
export function getBufferedRanges ( el: HTMLMediaElement ): BufferedRange[] {
	const ranges = el.buffered
	const result: BufferedRange[] = []
	for ( let i = 0; i < ranges.length; i++ ) result.push( { start: ranges.start( i ), end: ranges.end( i ) } )
	return result
}

/** The end of the buffered range that contains the playhead, or `null` when the playhead is outside every range. */
export function getBufferedEnd ( el: HTMLMediaElement ): number | null {
	const ranges = el.buffered
	const time = el.currentTime

	for ( let i = 0; i < ranges.length; i++ ) {
		if ( ranges.start( i ) <= time && time <= ranges.end( i ) ) return ranges.end( i )
	}
	return null
}

/** The element plays a live stream: its duration is `Infinity`. */
export function isLive ( el: HTMLMediaElement ): boolean {
	return el.duration === Infinity
}
