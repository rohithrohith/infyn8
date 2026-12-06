import { createElement } from 'react'
import type { VideoPlayerComponents, VideoPlayerLayout } from '@infyn8/react/video-player'
import { QaErrorOverlay, QaSpinner, SkipButton } from './CustomControls'

// Hoisted: inline components would remount on every render.
export const QA_COMPONENTS: Partial<VideoPlayerComponents> = {
	Spinner: QaSpinner,
	ErrorOverlay: QaErrorOverlay,
}

export type LayoutPreset = 'default' | 'minimal' | 'custom'

export const LAYOUT_PRESETS: Record<LayoutPreset, VideoPlayerLayout | undefined> = {
	default: undefined,
	minimal: {
		controlsBar: { left: ['play', 'time'], right: ['fullscreen'] },
		narrow: { controlsBar: { left: ['play'], right: ['fullscreen'] }, topRight: { controls: [] } },
	},
	custom: {
		controlsBar: {
			left: ['play', ['seekBackward', 'seekForward'], 'volume', 'time', createElement( SkipButton, { key: 'qa-skip' } )],
			right: [['captions', 'quality', 'settings', 'fullscreen']],
		},
	},
}
