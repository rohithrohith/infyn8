---
title: Keyboard shortcuts
---

# Keyboard shortcuts

:::info In progress

Keyboard shortcuts are being rebuilt. The bindings below are the planned defaults; options for scope and custom bindings will be documented here as they land.

:::

## Default bindings

| Action | Default keys |
| --- | --- |
| `togglePlay` | Space, `k` |
| `seekForward` / `seekBackward` | `ArrowRight`, `l` / `ArrowLeft`, `j` |
| `volumeUp` / `volumeDown` | `ArrowUp` / `ArrowDown` |
| `toggleMute` | `m` |
| `toggleFullscreen` | `f` |
| `togglePiP` | `p` |
| `toggleCaptions` | `c` |
| `seekToPercent` | `0`–`9` |
| `seekToStart` / `seekToEnd` | `Home` / `End` |
| `speedUp` / `speedDown` | `>` / `<` |
| `frameForward` / `frameBackward` | `.` / `,` (only while paused) |
| `nextChapter` / `prevChapter` | `Shift+ArrowRight` / `Shift+ArrowLeft` |
| `showShortcuts` | `?` |

## Binding format

A binding is a key, optionally preceded by modifiers, joined with `+`:

| Binding | Matches |
| --- | --- |
| `'k'` | <kbd>K</kbd>, with or without Caps Lock, but not <kbd>Shift</kbd>+<kbd>K</kbd> |
| `'Shift+k'` | <kbd>Shift</kbd>+<kbd>K</kbd> |
| `' '` or `'Space'` | <kbd>Space</kbd> |
| `'ArrowRight'` | <kbd>→</kbd> |
| `'Shift+ArrowRight'` | <kbd>Shift</kbd>+<kbd>→</kbd> |
| `'Mod+k'` | <kbd>⌘</kbd>+<kbd>K</kbd> on macOS, <kbd>Ctrl</kbd>+<kbd>K</kbd> elsewhere |
| `'KeyM'` | The physical key in the QWERTY <kbd>M</kbd> position, whatever character it types (<kbd>,</kbd> on AZERTY) |
| `'?'` | <kbd>?</kbd>, however your layout produces it |

### Keys

- **A single character** such as `'k'`, `'.'` or `'?'` is compared with [`event.key`](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key), the character the key types. Letters are case-insensitive.
- **A named key** such as `'ArrowRight'`, `'Home'`, `'End'` or `'Escape'` is compared with `event.key`. Names are case-sensitive and follow the [standard key values](https://developer.mozilla.org/en-US/docs/Web/API/UI_Events/Keyboard_event_key_values). `'Space'` is the same as `' '`.
- **`KeyA`–`KeyZ` and `Digit0`–`Digit9`** are compared with [`event.code`](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code), the physical key. Use them when a shortcut should stay in the same place on every keyboard layout.

### Modifiers

`Shift`, `Alt`, `Ctrl`, `Meta` and `Mod` (<kbd>⌘</kbd> on macOS, <kbd>Ctrl</kbd> elsewhere), in any order.

- <kbd>Ctrl</kbd>, <kbd>Alt</kbd> and <kbd>⌘</kbd>/<kbd>Meta</kbd> must match exactly: `'f'` does not fire on <kbd>Ctrl</kbd>+<kbd>F</kbd>, so browser shortcuts keep working.
- <kbd>Shift</kbd> must match exactly too, except for single non-letter characters such as `'?'`, `'>'` and `'<'`, where Shift is part of typing them.

An invalid binding, such as `'Ctrl+'` (no key) or `'Foo+k'` (unknown modifier), throws an error that names the problem.

## Custom shortcuts

:::info Coming in this release

You will be able to add your own shortcut actions alongside the built-in ones, with `keyboard.actions` in `configurePlayer()` or on `<VideoPlayer>`. Each action gets its own keys, a handler that receives the player, and an optional label and group for the shortcuts overlay. Full details and a live example will follow.

:::
