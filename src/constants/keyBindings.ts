import type { KeyBindingAction, KeyBindingsMap } from '../types/video-player/player.types'

export const DEFAULT_KEY_BINDINGS: KeyBindingsMap = {
	togglePlay: 'Space',
	seekForward: 'ArrowRight',
	seekBackward: 'ArrowLeft',
	volumeUp: 'ArrowUp',
	volumeDown: 'ArrowDown',
	toggleMute: 'KeyM',
	toggleFullscreen: 'KeyF',
	togglePiP: 'KeyP',
}

export const KEY_BINDING_ACTIONS = Object.keys( DEFAULT_KEY_BINDINGS ) as KeyBindingAction[]
