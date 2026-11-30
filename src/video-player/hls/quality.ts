import type { QualityLevel } from '../../types/video-player/player.types'
import { DEFAULT_STRINGS, formatPlayerString, type VideoPlayerStrings } from '../strings'

/** `'720p'`, or `'800 kbps'` for a level without a height. */
export function levelLabel ( level: Pick<QualityLevel, 'height' | 'bitrate'>, strings: VideoPlayerStrings = DEFAULT_STRINGS ): string {
	return level.height
		? formatPlayerString( strings, 'qualityHeight', { height: level.height } )
		: formatPlayerString( strings, 'qualityBitrate', { kbps: Math.round( level.bitrate / 1000 ) } )
}

/** `'720p'` for a locked level; `'Auto (720p)'` while ABR is on and a level is playing, else `'Auto'`. */
export function qualityLabel ( levels: QualityLevel[], currentQuality: number, activeQuality: number, strings: VideoPlayerStrings = DEFAULT_STRINGS ): string {
	const labelOf = ( index: number ) => {
		const level = levels.find( ( item ) => item.index === index )
		return level && levelLabel( level, strings )
	}

	if ( currentQuality !== -1 ) return labelOf( currentQuality ) ?? strings.auto

	const active = labelOf( activeQuality )
	return active ? formatPlayerString( strings, 'autoQuality', { auto: strings.auto, quality: active } ) : strings.auto
}
