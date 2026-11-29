/**
 * Every piece of control text the video player shows or announces: visible labels,
 * tooltips and accessible names. Templates use `{name}` placeholders filled by
 * {@link formatString}.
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
	seekSlider: string
	/** `{current}`, `{duration}` */
	seekSliderValue: string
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
	playbackSpeed: string
	quality: string
	cast: string
	/** `{menu}` - the back button in a menu's header, which shows that menu's title. */
	backFromMenu: string
	on: string
	off: string
	auto: string
	adaptive: string
	normal: string
	noCaptions: string
	fontFamily: string
	fontColor: string
	opacity: string
	backgroundColor: string
	backgroundOpacity: string
}

export const DEFAULT_STRINGS: VideoPlayerStrings = {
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
	seekSlider: 'Seek',
	seekSliderValue: '{current} of {duration}',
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
	playbackSpeed: 'Playback speed',
	quality: 'Quality',
	cast: 'Cast',
	backFromMenu: 'Back from {menu}',
	on: 'On',
	off: 'Off',
	auto: 'Auto',
	adaptive: 'Adaptive',
	normal: 'Normal',
	noCaptions: 'No captions',
	fontFamily: 'Font family',
	fontColor: 'Font color',
	opacity: 'Opacity',
	backgroundColor: 'Background color',
	backgroundOpacity: 'Background opacity',
}

/** Replaces each `{name}` in `template` with `values[name]`; placeholders without a value are left as they are. */
export function formatString ( template: string, values: Record<string, string | number> ): string {
	return template.replace( /\{(\w+)\}/g, ( match, name: string ) => name in values ? String( values[name] ) : match )
}
