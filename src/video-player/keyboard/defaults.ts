import type { KeyBinding } from './binding'

/** A built-in keyboard shortcut action. */
export type KeyboardAction =
	| 'togglePlay'
	| 'seekForward'
	| 'seekBackward'
	| 'volumeUp'
	| 'volumeDown'
	| 'toggleMute'
	| 'toggleFullscreen'
	| 'togglePiP'
	| 'toggleCaptions'
	| 'seekToPercent'
	| 'seekToStart'
	| 'seekToEnd'
	| 'speedUp'
	| 'speedDown'
	| 'frameForward'
	| 'frameBackward'
	| 'nextChapter'
	| 'prevChapter'
	| 'showShortcuts'

/** The built-in bindings. `seekToPercent` digit n seeks to n × 10%. */
export const DEFAULT_KEYBOARD_BINDINGS: Readonly<Record<KeyboardAction, KeyBinding | readonly KeyBinding[]>> = {
	togglePlay: [' ', 'k'],
	seekForward: ['ArrowRight', 'l'],
	seekBackward: ['ArrowLeft', 'j'],
	volumeUp: 'ArrowUp',
	volumeDown: 'ArrowDown',
	toggleMute: 'm',
	toggleFullscreen: 'f',
	togglePiP: 'p',
	toggleCaptions: 'c',
	seekToPercent: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
	seekToStart: 'Home',
	seekToEnd: 'End',
	speedUp: '>',
	speedDown: '<',
	frameForward: '.',
	frameBackward: ',',
	nextChapter: 'Shift+ArrowRight',
	prevChapter: 'Shift+ArrowLeft',
	showShortcuts: '?',
}

export const KEYBOARD_ACTIONS = Object.keys( DEFAULT_KEYBOARD_BINDINGS ) as KeyboardAction[]
