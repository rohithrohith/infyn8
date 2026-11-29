---
title: Keyboard shortcuts
---

# Keyboard shortcuts

:::info In progress

Keyboard shortcuts are being rebuilt. The bindings and [configuration](#configuration) below are final, but not every action runs yet, and `scope` currently behaves as `'focus'` whatever you set.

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

An invalid binding, such as `'Ctrl+'` (no key) or `'Foo+k'` (unknown modifier), is skipped and logged as an error under `video-player:keyboard` that names the problem. The other bindings keep working.

## Configuration

Set shortcuts for every player with `configurePlayer()`, or for one player with the `keyboard` prop:

```tsx
import { configurePlayer } from '@infyn8/react'

configurePlayer( {
  keyboard: {
    scope: 'focus',
    bindings: {
      togglePlay: [' ', 'k', 'Enter'],
      toggleMute: 'Mod+m',
    },
  },
} )
```

```tsx
<VideoPlayer
  src="/video.mp4"
  keyboard={{ bindings: { seekForward: ['ArrowRight', 'd'], seekBackward: ['ArrowLeft', 'a'] } }}
/>
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | `false` turns every shortcut off. |
| `scope` | `'focus' \| 'hover' \| 'global'` | `'focus'` | Where key presses are handled. |
| `bindings` | `Partial<Record<KeyboardAction, KeyBinding \| KeyBinding[] \| null>>` | | Keys per built-in action. |
| `actions` | `Record<string, CustomKeyboardAction \| null>` | | Your own shortcuts, see [Custom shortcuts](#custom-shortcuts). |

### Layers

Settings apply in this order, each one over the last:

1. The built-in defaults.
2. `configurePlayer( { keyboard } )`. Repeated calls merge the same way.
3. The `<VideoPlayer keyboard>` prop.

A layer **replaces** an action's bindings entirely; arrays are not combined. With the defaults above, `togglePlay: 'Enter'` leaves <kbd>Enter</kbd> as the only key for `togglePlay`. To add a key, list the defaults too.

`scope` and `enabled` come from the last layer that sets them.

### Unbinding

Set an action to `null` to remove its keys:

```tsx
<VideoPlayer src="/video.mp4" keyboard={{ bindings: { seekToPercent: null, showShortcuts: null } }} />
```

A later layer can bind it again.

### Disabling

Pass `false`, or `enabled: false`, to turn shortcuts off:

```tsx
configurePlayer( { keyboard: false } )          // every player
<VideoPlayer src="/video.mp4" keyboard={false} /> // this player only
```

`true` or `enabled: true` in a later layer turns them back on, with the bindings from every layer still applied.

### Conflicts

Each key runs one action. When two actions end up with the same key, one keeps it and the other loses only that key:

- A custom action keeps the key over a built-in action.
- Otherwise the action set in the later layer keeps it.

Bindings that match the same key press count as the same key, so `'K'` conflicts with `'k'` and `'Shift+?'` with `'?'`.

Each conflict logs one warning under `video-player:keyboard`, for example:

```text
Key binding conflict: "k" is bound to both "togglePlay" and "toggleMute"; "toggleMute" keeps it.
```

## Custom shortcuts

Add your own actions with `keyboard.actions`, in `configurePlayer()` or on `<VideoPlayer>`:

```tsx
<VideoPlayer
  src="/video.mp4"
  keyboard={{
    actions: {
      bookmark: {
        keys: 'b',
        label: 'Add bookmark',
        handler: ( { player } ) => saveBookmark( player.state.currentTime ),
      },
    },
  }}
/>
```

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `keys` | `KeyBinding \| KeyBinding[]` | | Keys that run the action. |
| `handler` | `( { player, event, binding } ) => void` | | Runs on the key press. `binding` is the matched binding as written in `keys`. |
| `label` | `string` | the action name | Text in the shortcuts overlay and tooltips. |
| `group` | `string` | `'Custom'` | Shortcuts overlay group. |
| `repeat` | `boolean` | `false` | Run again while the key is held. |
| `preventDefault` | `boolean` | `true` | Call `preventDefault()` on the key event. |

- Actions merge by name across layers; the later layer replaces the whole action. Set a name to `null` to remove an action from an earlier layer.
- A name must not be a built-in action name such as `togglePlay`. Such an action is ignored and logged as an error; rebind built-ins with `bindings`.
- A custom action keeps its key over a built-in one (see [Conflicts](#conflicts)).

:::info In progress

Custom actions are configured and resolved, but key presses don't run them yet. Handling, the shortcuts overlay and a live example are coming in this release.

:::
