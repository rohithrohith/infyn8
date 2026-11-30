import type { VideoPlayerComponents } from './components'
import Spinner from '../components/video-player/defaults/Spinner'
import ErrorOverlay from '../components/video-player/defaults/ErrorOverlay'
import StartOverlay from '../components/video-player/defaults/StartOverlay'
import CenterPlayButton from '../components/video-player/defaults/CenterPlayButton'
import SeekFlash from '../components/video-player/defaults/SeekFlash'
import ShortcutsOverlay from '../components/video-player/defaults/ShortcutsOverlay'
import Tooltip from '../components/video-player/defaults/Tooltip'

// Public only: internal code imports each default where it renders it, so this module is never part of an import cycle.
/** The built-in components, to wrap or reuse in your own `components`. They read the player's classes, icons and strings. */
export const DEFAULT_COMPONENTS: Readonly<VideoPlayerComponents> = Object.freeze( {
	Spinner,
	ErrorOverlay,
	StartOverlay,
	CenterPlayButton,
	SeekFlash,
	ShortcutsOverlay,
	Tooltip,
} )
