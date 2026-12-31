/** What `isBehindLiveEdge` reads from the `<video>` and, when it plays the stream, hls.js. */
export interface LivePosition {
	currentTime: number
	/** The end of the last seekable range; `null` while nothing is seekable. */
	seekableEnd: number | null
	/** hls.js's `liveSyncPosition`: where it plays a live stream from. `null` without hls.js. */
	liveSyncPosition: number | null
	/** The playlist's `#EXT-X-TARGETDURATION` (the longest segment), from hls.js. `null` without hls.js. */
	targetDuration: number | null
}

/**
 * Native HLS reports only the seekable end, and plays a few segments short of it (about three target durations).
 * Without the target duration, this many seconds from that end counts as behind: a guess that fits segments up to
 * about 8 seconds.
 */
export const NATIVE_LIVE_TOLERANCE = 30

/**
 * Playback is behind the live edge. With hls.js: more than two target durations behind its live sync position,
 * which moves up a segment at a time as the playlist refreshes. Otherwise: more than `NATIVE_LIVE_TOLERANCE`
 * seconds behind the seekable end. `false` when neither is known.
 */
export function isBehindLiveEdge ( { currentTime, seekableEnd, liveSyncPosition, targetDuration }: LivePosition ): boolean {
	if ( liveSyncPosition !== null && targetDuration ) return liveSyncPosition - currentTime > 2 * targetDuration
	if ( seekableEnd !== null ) return seekableEnd - currentTime > NATIVE_LIVE_TOLERANCE
	return false
}
