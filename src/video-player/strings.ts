/**
 * Every piece of text the video player shows or announces: visible labels, tooltips, menus, the shortcuts overlay
 * and accessible names. Templates use `{name}` placeholders, listed per key in {@link VideoPlayerStringPlaceholders}.
 */
export interface VideoPlayerStrings {
	play: string
	pause: string
	/** The interaction area over the video, while paused. */
	playVideo: string
	/** The interaction area over the video, while playing. */
	pauseVideo: string
	mute: string
	unmute: string
	volume: string
	/** `{percent}` */
	volumeValue: string
	/** `{seconds}` */
	seekForward: string
	/** `{seconds}` */
	seekBackward: string
	/** `{seconds}` - the short form used in menus. */
	seekForwardShort: string
	/** `{seconds}` - the short form used in menus. */
	seekBackwardShort: string
	/** `{seconds}` - shown over the video after a double-tap seek. */
	seekFlashForward: string
	/** `{seconds}` - shown over the video after a double-tap seek. */
	seekFlashBackward: string
	seekSlider: string
	/** `{current}`, `{duration}` */
	seekSliderValue: string
	/** `{current}`, `{duration}` - the time display's visible text. */
	timeDisplay: string
	/** `{time}`, `{duration}` - the time display's accessible name; `{time}` is the shown time. */
	timeDisplayLabel: string
	/** `{time}` - the time display's accessible name for a live stream, which shows no duration; a click goes to the live edge. */
	timeDisplayLiveLabel: string
	/** `{time}` - `timeDisplayLiveLabel` while playback is behind the live edge. */
	timeDisplayBehindLiveLabel: string
	/** The time display's tooltip during a live stream. */
	goToLive: string
	enterFullscreen: string
	exitFullscreen: string
	pictureInPicture: string
	exitPictureInPicture: string
	captions: string
	captionStyleSettings: string
	settings: string
	chapters: string
	/** `{title}` - the chapters button, which shows the current chapter's title. */
	currentChapter: string
	closeChapters: string
	keyboardShortcuts: string
	closeKeyboardShortcuts: string
	/** The error overlay's text, after a media error. */
	playbackError: string
	/** The error overlay's button. */
	retry: string
	playbackSpeed: string
	/** `{rate}` - one playback speed, e.g. `1.5x`. */
	playbackRateValue: string
	quality: string
	/** `{height}` - a quality level with a known height, e.g. `720p`. */
	qualityHeight: string
	/** `{kbps}` - a quality level without a height. */
	qualityBitrate: string
	/** `{auto}`, `{quality}` - automatic quality while a level is playing, e.g. `Auto (720p)`. */
	autoQuality: string
	cast: string
	/** `{menu}` - the back button in a menu's header, which shows that menu's title. */
	backFromMenu: string
	stateOn: string
	stateOff: string
	auto: string
	adaptive: string
	normal: string
	noCaptions: string
	fontFamily: string
	fontColor: string
	opacity: string
	backgroundColor: string
	backgroundOpacity: string
	fontSansSerif: string
	fontSerif: string
	fontMonospace: string
	colorWhite: string
	colorYellow: string
	colorBlue: string
	colorBlack: string
	/** `{percent}` */
	opacityValue: string

	/** Shortcuts overlay group titles. A custom action's `group` that equals a built-in group's English title joins it. */
	shortcutsGroupPlayback: string
	shortcutsGroupSeeking: string
	shortcutsGroupVolume: string
	shortcutsGroupDisplay: string
	shortcutsGroupChapters: string
	/** Custom actions without a `group`. */
	shortcutsGroupCustom: string

	/** Shortcuts overlay descriptions, one per built-in action. */
	shortcutTogglePlay: string
	shortcutSpeedUp: string
	shortcutSpeedDown: string
	shortcutFrameForward: string
	shortcutFrameBackward: string
	shortcutSeekForward: string
	shortcutSeekBackward: string
	shortcutSeekToPercent: string
	shortcutSeekToStart: string
	shortcutSeekToEnd: string
	shortcutVolumeUp: string
	shortcutVolumeDown: string
	shortcutToggleMute: string
	shortcutToggleFullscreen: string
	shortcutTogglePiP: string
	shortcutToggleCaptions: string
	shortcutShowShortcuts: string
	shortcutNextChapter: string
	shortcutPrevChapter: string

	/** Key names in shortcut labels outside macOS (macOS uses symbols). `aria-keyshortcuts` always uses the spec names. */
	keySpace: string
	keyCtrl: string
	keyAlt: string
	keyShift: string
	keyMeta: string
}

/** The placeholders each template string takes. Keys not listed here take none. */
export interface VideoPlayerStringPlaceholders {
	volumeValue: 'percent'
	seekForward: 'seconds'
	seekBackward: 'seconds'
	seekForwardShort: 'seconds'
	seekBackwardShort: 'seconds'
	seekFlashForward: 'seconds'
	seekFlashBackward: 'seconds'
	seekSliderValue: 'current' | 'duration'
	timeDisplay: 'current' | 'duration'
	timeDisplayLabel: 'time' | 'duration'
	timeDisplayLiveLabel: 'time'
	timeDisplayBehindLiveLabel: 'time'
	currentChapter: 'title'
	playbackRateValue: 'rate'
	qualityHeight: 'height'
	qualityBitrate: 'kbps'
	autoQuality: 'auto' | 'quality'
	backFromMenu: 'menu'
	opacityValue: 'percent'
}

export type VideoPlayerTemplateString = keyof VideoPlayerStringPlaceholders

export const DEFAULT_STRINGS: Readonly<VideoPlayerStrings> = {
	play: 'Play',
	pause: 'Pause',
	playVideo: 'Play video',
	pauseVideo: 'Pause video',
	mute: 'Mute',
	unmute: 'Unmute',
	volume: 'Volume',
	volumeValue: '{percent}%',
	seekForward: 'Seek forward {seconds} seconds',
	seekBackward: 'Seek backward {seconds} seconds',
	seekForwardShort: 'Forward {seconds}s',
	seekBackwardShort: 'Back {seconds}s',
	seekFlashForward: '+{seconds}s',
	seekFlashBackward: '-{seconds}s',
	seekSlider: 'Seek',
	seekSliderValue: '{current} of {duration}',
	timeDisplay: '{current} / {duration}',
	timeDisplayLabel: 'Time {time} of {duration}',
	timeDisplayLiveLabel: 'Time {time}, live. Go to the live edge',
	timeDisplayBehindLiveLabel: 'Time {time}, behind live. Go to the live edge',
	goToLive: 'Go to the live edge',
	enterFullscreen: 'Enter fullscreen',
	exitFullscreen: 'Exit fullscreen',
	pictureInPicture: 'Picture-in-picture',
	exitPictureInPicture: 'Exit picture-in-picture',
	captions: 'Captions',
	captionStyleSettings: 'Caption style settings',
	settings: 'Settings',
	chapters: 'Chapters',
	currentChapter: 'Chapters: {title}',
	closeChapters: 'Close chapters',
	keyboardShortcuts: 'Keyboard shortcuts',
	closeKeyboardShortcuts: 'Close keyboard shortcuts',
	playbackError: 'This video could not be played.',
	retry: 'Retry',
	playbackSpeed: 'Playback speed',
	playbackRateValue: '{rate}x',
	quality: 'Quality',
	qualityHeight: '{height}p',
	qualityBitrate: '{kbps} kbps',
	autoQuality: '{auto} ({quality})',
	cast: 'Cast',
	backFromMenu: 'Back from {menu}',
	stateOn: 'On',
	stateOff: 'Off',
	auto: 'Auto',
	adaptive: 'Adaptive',
	normal: 'Normal',
	noCaptions: 'No captions',
	fontFamily: 'Font family',
	fontColor: 'Font color',
	opacity: 'Opacity',
	backgroundColor: 'Background color',
	backgroundOpacity: 'Background opacity',
	fontSansSerif: 'Sans-serif',
	fontSerif: 'Serif',
	fontMonospace: 'Monospace',
	colorWhite: 'White',
	colorYellow: 'Yellow',
	colorBlue: 'Blue',
	colorBlack: 'Black',
	opacityValue: '{percent}%',

	shortcutsGroupPlayback: 'Playback',
	shortcutsGroupSeeking: 'Seeking',
	shortcutsGroupVolume: 'Volume',
	shortcutsGroupDisplay: 'Display',
	shortcutsGroupChapters: 'Chapters',
	shortcutsGroupCustom: 'Custom',

	shortcutTogglePlay: 'Play / pause',
	shortcutSpeedUp: 'Speed up',
	shortcutSpeedDown: 'Slow down',
	shortcutFrameForward: 'Next frame (while paused)',
	shortcutFrameBackward: 'Previous frame (while paused)',
	shortcutSeekForward: 'Seek forward',
	shortcutSeekBackward: 'Seek backward',
	shortcutSeekToPercent: 'Seek to 0–90%',
	shortcutSeekToStart: 'Go to start',
	shortcutSeekToEnd: 'Go to end',
	shortcutVolumeUp: 'Volume up',
	shortcutVolumeDown: 'Volume down',
	shortcutToggleMute: 'Mute / unmute',
	shortcutToggleFullscreen: 'Fullscreen',
	shortcutTogglePiP: 'Picture-in-picture',
	shortcutToggleCaptions: 'Captions',
	shortcutShowShortcuts: 'Keyboard shortcuts',
	shortcutNextChapter: 'Next chapter',
	shortcutPrevChapter: 'Previous chapter',

	keySpace: 'Space',
	keyCtrl: 'Ctrl',
	keyAlt: 'Alt',
	keyShift: 'Shift',
	keyMeta: 'Meta',
}

/** Replaces each `{name}` in `template` with `values[name]`; placeholders without a value are left as they are. */
export function formatString ( template: string, values: Record<string, string | number> ): string {
	return template.replace( /\{(\w+)\}/g, ( match, name: string ) => Object.hasOwn( values, name ) ? String( values[name] ) : match )
}

/** `strings[key]` with its placeholders filled; the compiler checks that every placeholder of `key` gets a value. */
export function formatPlayerString<K extends VideoPlayerTemplateString> (
	strings: VideoPlayerStrings,
	key: K,
	values: Record<VideoPlayerStringPlaceholders[K], string | number>
): string {
	return formatString( strings[key], values )
}

/**
 * `overrides` over `base`, key by key. Keys that are missing, `undefined` or not strings keep the base text, and
 * unknown keys are dropped, so a partial or out-of-date translation still renders every label.
 */
export function mergeStrings ( base: VideoPlayerStrings, ...overrides: Array<Partial<VideoPlayerStrings> | undefined> ): VideoPlayerStrings {
	const merged = { ...base }
	for ( const layer of overrides ) {
		if ( !layer ) continue
		for ( const key of Object.keys( base ) as Array<keyof VideoPlayerStrings> ) {
			const value = layer[key]
			if ( typeof value === 'string' ) merged[key] = value
		}
	}
	return merged
}
