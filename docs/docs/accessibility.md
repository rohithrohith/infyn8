---
title: Accessibility
---

# Accessibility

Every built-in control has an accessible name, and the ones that change state say so. A screen reader user hears what a button will do and what state it is in, and can find controls by name (for example "Settings" or "Seek").

All control text lives in one place in the package, `src/video-player/strings.ts`. A later release will let you replace it for translation or custom wording; there is no prop for it yet.

## Buttons

Icon-only buttons have an `aria-label`. Their icons have `aria-hidden="true"`, so the icon is never read on top of the label. Buttons fall into two groups:

- **The label changes with the state.** It names the action the button will take now.
- **The label stays the same.** The button is a toggle, and `aria-pressed` reports whether it is on.

| Control | Accessible name | State |
| --- | --- | --- |
| Play / pause | "Play" while paused, "Pause" while playing | label changes |
| Mute | "Mute", or "Unmute" while muted or at volume 0 | label changes |
| Fullscreen | "Enter fullscreen" / "Exit fullscreen" | label changes |
| Seek buttons (touch devices) | "Seek forward 10 seconds" / "Seek backward 10 seconds", using the configured `seekStep` | - |
| Picture-in-picture | "Picture-in-picture" | `aria-pressed` |
| Captions | "Captions" | `aria-pressed` (on/off toggle) |
| Cast (only when [casting](./casting.md) is on) | "Cast" | - |
| Video area | "Play video" / "Pause video" | label changes |
| Centered play button (touch devices) | "Play" / "Pause" | label changes |
| Chapters close button | "Close chapters" | - |
| Menu back button | "Back from \{menu\}", e.g. "Back from Playback speed" | - |

Options inside menus (playback speed, quality, caption track, caption styles) are buttons named by their visible text. The selected one has `aria-pressed="true"`.

## Popups

Buttons that open a popup have `aria-haspopup="dialog"` and `aria-expanded`, and the popup itself has `role="dialog"` with a matching name.

| Trigger | Accessible name | Popup name |
| --- | --- | --- |
| Settings | "Settings" | "Settings" |
| Playback speed | "Playback speed" | "Playback speed" |
| Quality (when used as a standalone control) | "Quality" | "Quality" |
| Captions (popper variant) | "Captions" | "Captions" |
| Chapters | "Chapters: \{title\}", e.g. "Chapters: Intro" | "Chapters" |

The chapters button shows the current chapter's title, and its name starts with "Chapters" so it says what the button opens.

## Sliders

| Slider | Role | Name | Value |
| --- | --- | --- | --- |
| Timeline | `role="slider"` | "Seek" | `aria-valuemin` 0, `aria-valuemax` the duration and `aria-valuenow` the current time, all in whole seconds; `aria-valuetext` like "1:23 of 5:00" |
| Volume | native range input | "Volume" | 0-100; `aria-valuetext` like "40%" |

The timeline is focusable. While it has focus, the player's [keyboard shortcuts](./keyboard-shortcuts.md) apply, so the arrow keys seek.

## Default strings

| Key | Text |
| --- | --- |
| `play` / `pause` | Play / Pause |
| `playVideo` / `pauseVideo` | Play video / Pause video |
| `mute` / `unmute` | Mute / Unmute |
| `volume` | Volume |
| `volumeValue` | \{percent\}% |
| `seekForward` / `seekBackward` | Seek forward \{seconds\} seconds / Seek backward \{seconds\} seconds |
| `seekForwardShort` / `seekBackwardShort` | Forward \{seconds\}s / Back \{seconds\}s (menus and tooltips) |
| `seekSlider` | Seek |
| `seekSliderValue` | \{current\} of \{duration\} |
| `enterFullscreen` / `exitFullscreen` | Enter fullscreen / Exit fullscreen |
| `pictureInPicture` / `exitPictureInPicture` | Picture-in-picture / Exit picture-in-picture |
| `captions` | Captions |
| `captionStyleSettings` | Caption style settings |
| `settings` | Settings |
| `chapters` | Chapters |
| `currentChapter` | Chapters: \{title\} |
| `closeChapters` | Close chapters |
| `playbackSpeed` | Playback speed |
| `quality` | Quality |
| `cast` | Cast |
| `backFromMenu` | Back from \{menu\} |
| `on` / `off` | On / Off |
| `auto` / `adaptive` / `normal` | Auto / Adaptive / Normal |
| `noCaptions` | No captions |
| `fontFamily`, `fontColor`, `opacity`, `backgroundColor`, `backgroundOpacity` | Caption style menu titles |

Tooltips use the same strings as the accessible names.
