import type { QualityLevel } from '../../types/video-player/player.types'

/** `'720p'` for a locked level; `'Auto (720p)'` while ABR is on and a level is playing, else `'Auto'`. */
export function qualityLabel ( levels: QualityLevel[], currentQuality: number, activeQuality: number, autoLabel: string ): string {
	const labelOf = ( index: number ) => levels.find( ( level ) => level.index === index )?.label

	if ( currentQuality !== -1 ) return labelOf( currentQuality ) ?? autoLabel

	const active = labelOf( activeQuality )
	return active ? `${autoLabel} (${active})` : autoLabel
}
