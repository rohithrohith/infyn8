---
title: Translations (i18n)
---

# Translations (i18n)

Everything the player shows or announces comes from one set of strings: button labels and
tooltips, accessible names, menu items, the keyboard shortcuts dialog and the key names in
shortcut hints. The built-in set is English (`DEFAULT_STRINGS`). Replace any of it with the
`strings` option.

```tsx
import { configurePlayer } from '@infyn8/react'
import { VideoPlayer } from '@infyn8/react/video-player'

// Every player
configurePlayer( { strings: { settings: 'Options' } } )

// One player; overrides configurePlayer() key by key.
<VideoPlayer src="/video.mp4" strings={{ playbackSpeed: 'Speed' }} />
```

`strings` takes a partial `VideoPlayerStrings`. Each player resolves its text as
built-in English ← `configurePlayer({ strings })` ← the `strings` prop, key by key. A key you
leave out, or set to `undefined`, keeps the text below it, so a partial or out-of-date
translation still labels every control. Unknown keys are ignored. Changes apply live, so you can
switch language without remounting the player.

## Example: Hindi

Put the translation in its own module and type it with `VideoPlayerStrings`:

```ts title="player-strings.hi.ts"
import type { VideoPlayerStrings } from '@infyn8/react/video-player'

export const hi: Partial<VideoPlayerStrings> = {
	play: 'चलाएँ',
	pause: 'रोकें',
	playVideo: 'वीडियो चलाएँ',
	pauseVideo: 'वीडियो रोकें',
	mute: 'म्यूट करें',
	unmute: 'अनम्यूट करें',
	volume: 'आवाज़',
	seekForward: '{seconds} सेकंड आगे जाएँ',
	seekBackward: '{seconds} सेकंड पीछे जाएँ',
	seekSlider: 'समय बदलें',
	seekSliderValue: '{duration} में से {current}',
	enterFullscreen: 'फ़ुल स्क्रीन',
	exitFullscreen: 'फ़ुल स्क्रीन से बाहर निकलें',
	captions: 'कैप्शन',
	settings: 'सेटिंग',
	playbackSpeed: 'प्लेबैक स्पीड',
	normal: 'सामान्य',
	currentChapter: 'अध्याय: {title}',
	keyboardShortcuts: 'कीबोर्ड शॉर्टकट',
	shortcutsGroupPlayback: 'प्लेबैक',
	shortcutTogglePlay: 'चलाएँ / रोकें',
	keySpace: 'स्पेस',
}
```

Then pass it to every player, or to one:

```tsx title="App.tsx"
import { configurePlayer } from '@infyn8/react'
import { VideoPlayer } from '@infyn8/react/video-player'
import { hi } from './player-strings.hi'

configurePlayer( { strings: hi } )

export function Lesson () {
	return (
		<div lang="hi">
			<VideoPlayer src="/lesson.m3u8" />
		</div>
	)
}
```

The keys not in `hi` (quality, cast, caption styles, ...) stay in English. Set `lang` on the page
or on an element around the player, so screen readers pronounce the text in the right language;
the player doesn't set it.

To get a compile error for every key you haven't translated yet, type the object as the full
`VideoPlayerStrings` instead of `Partial<VideoPlayerStrings>`.

To switch language at runtime, pass a different object:

```tsx
const STRINGS = { en: {}, hi }

<VideoPlayer src="/lesson.m3u8" strings={STRINGS[language]} />
```

## Placeholders

Some strings are templates. `{name}` is replaced with a value when the text is shown, for example
`seekForward: '{seconds} सेकंड आगे जाएँ'` becomes "10 सेकंड आगे जाएँ". You can move a placeholder
anywhere in the text or repeat it. A placeholder the key doesn't take is left as it is.
The placeholders of every key are in the table below and in the `VideoPlayerStringPlaceholders`
type.

For custom controls, `formatPlayerString` fills a key's placeholders and type-checks them:

```ts
import { DEFAULT_STRINGS, formatPlayerString } from '@infyn8/react/video-player'

formatPlayerString( DEFAULT_STRINGS, 'seekSliderValue', { current: '1:23', duration: '5:00' } ) // '1:23 of 5:00'
formatPlayerString( DEFAULT_STRINGS, 'seekSliderValue', { current: '1:23' } ) // type error: `duration` is missing
```

## What isn't in the strings

- **Your data**: chapter titles, caption track labels, transcript text and the `label` / `group`
  of [custom keyboard actions](./keyboard-shortcuts.md) are shown as you pass them. Translate them
  where you build that data.
- **Times** like `01:23` and the arrow and macOS modifier symbols (`←`, `⌘`, `⇧`) are the same in
  every language.
- **`aria-keyshortcuts`** values (`Control+K`, `Space`) are names defined by the ARIA spec, not
  display text, so they stay in English.

A custom action's `group` that is one of the built-in group names in English (`'Playback'`,
`'Seeking'`, `'Volume'`, `'Display'`, `'Chapters'`) still joins that group when its title is
translated. A custom action without a `group` is listed under `shortcutsGroupCustom`.

## All string keys

`DEFAULT_STRINGS` holds the English text; start a translation by copying it.

| Key | Default (English) | Placeholders |
| --- | --- | --- |
| `play` | `Play` | - |
| `pause` | `Pause` | - |
| `playVideo` | `Play video` | - |
| `pauseVideo` | `Pause video` | - |
| `mute` | `Mute` | - |
| `unmute` | `Unmute` | - |
| `volume` | `Volume` | - |
| `volumeValue` | `{percent}%` | `{percent}` |
| `seekForward` | `Seek forward {seconds} seconds` | `{seconds}` |
| `seekBackward` | `Seek backward {seconds} seconds` | `{seconds}` |
| `seekForwardShort` | `Forward {seconds}s` | `{seconds}` |
| `seekBackwardShort` | `Back {seconds}s` | `{seconds}` |
| `seekFlashForward` | `+{seconds}s` | `{seconds}` |
| `seekFlashBackward` | `-{seconds}s` | `{seconds}` |
| `seekSlider` | `Seek` | - |
| `seekSliderValue` | `{current} of {duration}` | `{current}`, `{duration}` |
| `timeDisplay` | `{current} / {duration}` | `{current}`, `{duration}` |
| `timeDisplayLabel` | `Time {time} of {duration}` | `{time}`, `{duration}` |
| `timeDisplayLiveLabel` | `Time {time}, live. Go to the live edge` | `{time}` |
| `timeDisplayBehindLiveLabel` | `Time {time}, behind live. Go to the live edge` | `{time}` |
| `goToLive` | `Go to the live edge` | - |
| `enterFullscreen` | `Enter fullscreen` | - |
| `exitFullscreen` | `Exit fullscreen` | - |
| `pictureInPicture` | `Picture-in-picture` | - |
| `exitPictureInPicture` | `Exit picture-in-picture` | - |
| `captions` | `Captions` | - |
| `captionStyleSettings` | `Caption style settings` | - |
| `settings` | `Settings` | - |
| `chapters` | `Chapters` | - |
| `currentChapter` | `Chapters: {title}` | `{title}` |
| `closeChapters` | `Close chapters` | - |
| `keyboardShortcuts` | `Keyboard shortcuts` | - |
| `closeKeyboardShortcuts` | `Close keyboard shortcuts` | - |
| `playbackError` | `This video could not be played.` | - |
| `retry` | `Retry` | - |
| `playbackSpeed` | `Playback speed` | - |
| `playbackRateValue` | `{rate}x` | `{rate}` |
| `quality` | `Quality` | - |
| `qualityHeight` | `{height}p` | `{height}` |
| `qualityBitrate` | `{kbps} kbps` | `{kbps}` |
| `autoQuality` | `{auto} ({quality})` | `{auto}`, `{quality}` |
| `cast` | `Cast` | - |
| `backFromMenu` | `Back from {menu}` | `{menu}` |
| `stateOn` | `On` | - |
| `stateOff` | `Off` | - |
| `auto` | `Auto` | - |
| `adaptive` | `Adaptive` | - |
| `normal` | `Normal` | - |
| `noCaptions` | `No captions` | - |
| `fontFamily` | `Font family` | - |
| `fontColor` | `Font color` | - |
| `opacity` | `Opacity` | - |
| `backgroundColor` | `Background color` | - |
| `backgroundOpacity` | `Background opacity` | - |
| `fontSansSerif` | `Sans-serif` | - |
| `fontSerif` | `Serif` | - |
| `fontMonospace` | `Monospace` | - |
| `colorWhite` | `White` | - |
| `colorYellow` | `Yellow` | - |
| `colorBlue` | `Blue` | - |
| `colorBlack` | `Black` | - |
| `opacityValue` | `{percent}%` | `{percent}` |
| `shortcutsGroupPlayback` | `Playback` | - |
| `shortcutsGroupSeeking` | `Seeking` | - |
| `shortcutsGroupVolume` | `Volume` | - |
| `shortcutsGroupDisplay` | `Display` | - |
| `shortcutsGroupChapters` | `Chapters` | - |
| `shortcutsGroupCustom` | `Custom` | - |
| `shortcutTogglePlay` | `Play / pause` | - |
| `shortcutSpeedUp` | `Speed up` | - |
| `shortcutSpeedDown` | `Slow down` | - |
| `shortcutFrameForward` | `Next frame (while paused)` | - |
| `shortcutFrameBackward` | `Previous frame (while paused)` | - |
| `shortcutSeekForward` | `Seek forward` | - |
| `shortcutSeekBackward` | `Seek backward` | - |
| `shortcutSeekToPercent` | `Seek to 0–90%` | - |
| `shortcutSeekToStart` | `Go to start` | - |
| `shortcutSeekToEnd` | `Go to end` | - |
| `shortcutVolumeUp` | `Volume up` | - |
| `shortcutVolumeDown` | `Volume down` | - |
| `shortcutToggleMute` | `Mute / unmute` | - |
| `shortcutToggleFullscreen` | `Fullscreen` | - |
| `shortcutTogglePiP` | `Picture-in-picture` | - |
| `shortcutToggleCaptions` | `Captions` | - |
| `shortcutShowShortcuts` | `Keyboard shortcuts` | - |
| `shortcutNextChapter` | `Next chapter` | - |
| `shortcutPrevChapter` | `Previous chapter` | - |
| `keySpace` | `Space` | - |
| `keyCtrl` | `Ctrl` | - |
| `keyAlt` | `Alt` | - |
| `keyShift` | `Shift` | - |
| `keyMeta` | `Meta` | - |
