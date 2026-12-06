// Type-level tests, checked by `npm run typecheck`; excluded from the package build.
import type { VideoPlayerProps } from './player.types'

// `tracks` takes plain objects, not live TextTracks: the player only reads these fields.
export const PLAIN_TRACKS: VideoPlayerProps['tracks'] = [
	{ src: 'en.vtt', language: 'en', label: 'English', kind: 'captions', default: true },
	{ src: 'fr.vtt' },
]
