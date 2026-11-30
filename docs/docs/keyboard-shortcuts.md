---
title: Keyboard shortcuts
---

import KeyboardShortcutsExample from '@site/src/components/KeyboardShortcutsExample'

# Keyboard shortcuts

Click the player (or tab to it) and use these keys. Every binding can be changed, removed or added to; see [Configuration](#configuration). To handle keys while the pointer is over the player, or anywhere on the page, set its [scope](#scope).

## Default shortcuts

| Action | Keys | What it does |
| --- | --- | --- |
| `togglePlay` | <kbd>Space</kbd>, <kbd>K</kbd> | Play or pause. |
| `seekForward` | <kbd>→</kbd>, <kbd>L</kbd> | Seek forward by `seekStep` (10 s by default). |
| `seekBackward` | <kbd>←</kbd>, <kbd>J</kbd> | Seek back by `seekStep`. |
| `volumeUp` | <kbd>↑</kbd> | Volume +10%, up to 100%. |
| `volumeDown` | <kbd>↓</kbd> | Volume −10%; at 0% the player is muted. |
| `toggleMute` | <kbd>M</kbd> | Mute or unmute. |
| `toggleFullscreen` | <kbd>F</kbd> | Enter or exit fullscreen. |
| `togglePiP` | <kbd>P</kbd> | Enter or exit picture-in-picture. |
| `toggleCaptions` | <kbd>C</kbd> | Turn captions on or off. |
| `seekToPercent` | <kbd>0</kbd>–<kbd>9</kbd> | Seek to that tenth of the video: <kbd>3</kbd> → 30%. |
| `seekToStart` | <kbd>Home</kbd> | Seek to the start. |
| `seekToEnd` | <kbd>End</kbd> | Seek to the end. |
| `speedUp` | <kbd>&gt;</kbd> | Next faster rate in `playbackRateOptions`. |
| `speedDown` | <kbd>&lt;</kbd> | Next slower rate in `playbackRateOptions`. |
| `frameForward` | <kbd>.</kbd> | One frame (1/30 s) forward. Only while paused. |
| `frameBackward` | <kbd>,</kbd> | One frame (1/30 s) back. Only while paused. |
| `nextChapter` | <kbd>Shift</kbd>+<kbd>→</kbd> | Start of the next chapter. |
| `prevChapter` | <kbd>Shift</kbd>+<kbd>←</kbd> | Start of the current chapter; within its first 3 s, start of the previous one. |
| `showShortcuts` | <kbd>?</kbd> | Show the shortcuts overlay. |

- Keyboard seeks follow the same rules as every other seek: they fire `before:seek` with `source: 'keyboard'`, and a seek into a `playable: false` chapter is redirected. The chapter shortcuts skip `playable: false` chapters.
- Seeks show the seek flash with the seconds actually moved.
- A `seekToPercent` key that names a digit (`'7'`, `'Digit7'`) seeks to that tenth. Any other key you bind to it uses its position in the list: the first is 0%, the second 10%, and so on.

## When shortcuts are ignored

A key press runs no shortcut when:

- Another handler already called `preventDefault()` on it, or it is part of IME composition (`isComposing`).
- Focus is in a text field: an `<input>` (other than `type="range"`), `<textarea>`, `<select>` or `contenteditable` element.
- Focus is on a slider (`<input type="range">` or `[role=slider]`) and the key is an arrow, <kbd>Home</kbd>, <kbd>End</kbd>, <kbd>PageUp</kbd> or <kbd>PageDown</kbd>. Sliders such as the volume slider keep those keys.
- Focus is inside a menu, listbox or dialog (`[role=menu]`, `[role=listbox]`, `[role=dialog]`, except the shortcuts overlay) and the key is an arrow, <kbd>Enter</kbd>, <kbd>Space</kbd> or <kbd>Escape</kbd>.
- Focus is on a button (`<button>` or `[role=button]`) and the key is <kbd>Space</kbd> or <kbd>Enter</kbd>, so the button is pressed instead.
- <kbd>Ctrl</kbd>, <kbd>Alt</kbd> or <kbd>⌘</kbd>/<kbd>Meta</kbd> is held and no binding uses it, so browser shortcuts such as <kbd>Ctrl</kbd>+<kbd>F</kbd> keep working.
- The key is held down and the action is a toggle (`togglePlay`, `toggleMute`, `toggleFullscreen`, `togglePiP`, `toggleCaptions`, `showShortcuts`): toggles run once per press. Other actions, such as seeking and volume, repeat while the key is held.

The focused element is read from `event.composedPath()[0]`, so a text field inside a shadow root counts too.

A key press that runs a shortcut always gets `preventDefault()`, so <kbd>Space</kbd> doesn't scroll the page. So do the repeats of a held toggle key, even though they don't run it again.

## Cancel or intercept a shortcut

Before it runs, each shortcut fires the cancelable `before:shortcut` event with the action and the binding that matched. Call `preventDefault()` to skip it, and run something else instead if you like:

```tsx
<VideoPlayer
  src="/video.mp4"
  onBeforeShortcut={( e ) => {
    // e.detail is e.g. { action: 'toggleFullscreen', binding: 'f' }
    if ( e.detail.action === 'toggleFullscreen' && isEmbedded ) {
      e.preventDefault()
      openInNewTab()
    }
  }}
/>
```

- `e.detail.action` is the built-in action, or the name of a [custom action](#custom-shortcuts).
- `e.detail.binding` is the binding that matched, as you wrote it, e.g. `'k'` or `'Shift+ArrowRight'`.
- `e.nativeEvent` is the `KeyboardEvent`.

The key event's default is prevented even when you cancel the shortcut. You can also listen with `player.on( 'before:shortcut', … )` on the [player instance](./player-instance.md).

To turn a shortcut off for good, [unbind it](#unbinding) instead.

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

### Scope

`scope` sets where a player listens for keys:

| Scope | Handles keys |
| --- | --- |
| `'focus'` (default) | While focus is inside the player: on the player itself, a control, the timeline or a `panel`. |
| `'hover'` | As `'focus'`, and also while the pointer is over the player. |
| `'global'` | Anywhere on the page. With several `'global'` players, only the one you last clicked or focused handles them. |

Every player on the page shares one set of document listeners, and each key press goes to one player at most:

1. The player focus is in, whatever its scope. Focus inside a player never passes its keys to another one, even when that player's shortcuts are disabled.
2. Otherwise, a `'hover'` or `'global'` player under the pointer.
3. Otherwise, the `'global'` player you last clicked or focused (before any interaction, the first one rendered).

The [rules for ignored keys](#when-shortcuts-are-ignored) apply in every scope, so with `'global'`, typing in a text field elsewhere on the page doesn't run shortcuts.

```tsx
<VideoPlayer src="/lesson.mp4" keyboard={{ scope: 'global' }} />
```

### Conflicts

Each key runs one action. When two actions end up with the same key, one keeps it and the other loses only that key:

- A custom action keeps the key over a built-in action.
- Otherwise the action set in the later layer keeps it.

Bindings that match the same key press count as the same key, so `'K'` conflicts with `'k'` and `'Shift+?'` with `'?'`.

Each conflict logs one warning under `video-player:keyboard`, for example:

```text
Key binding conflict: "k" is bound to both "togglePlay" and "toggleMute"; "toggleMute" keeps it.
```

## Shortcut labels & accessibility

Control buttons show the first key of their action in the tooltip, and list every key in [`aria-keyshortcuts`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-keyshortcuts) so screen readers announce them. Both follow your bindings: rebind `togglePlay` and the play button's hint changes with it. An unbound action, or `keyboard={false}`, removes the hint and the attribute.

The hint's key names (`Space`, and `Ctrl`, `Alt`, `Shift`, `Meta` outside macOS) come from the player's [strings](./translations.md), so they can be translated. `aria-keyshortcuts` always uses the spec names.

| Control | Action |
| --- | --- |
| Play / Pause | `togglePlay` |
| Seek forward / back | `seekForward` / `seekBackward` |
| Mute (`aria-keyshortcuts` only, it has no tooltip) | `toggleMute` |
| Fullscreen | `toggleFullscreen` |
| Picture-in-picture | `togglePiP` |
| Captions (on/off button, not the popup) | `toggleCaptions` |

Labels depend on the platform:

| Binding | macOS | Windows / Linux | `aria-keyshortcuts` |
| --- | --- | --- | --- |
| `' '` | Space | Space | `Space` |
| `'k'`, `'KeyK'` | K | K | `K` |
| `'Shift+ArrowRight'` | ⇧→ | Shift+→ | `Shift+ArrowRight` |
| `'Mod+k'` | ⌘K | Ctrl+K | `Meta+K` / `Control+K` |
| `'Ctrl+Alt+x'` | ⌃⌥X | Ctrl+Alt+X | `Control+Alt+X` |
| `'Shift+?'` | ? | ? | `?` |

Shift is left out where it is part of typing the key, as with `'?'`.

### In your own controls

`useShortcutLabel( action )` returns the label of an action's first key, or `null` when it is unbound. `useAriaKeyShortcuts( action )` returns the `aria-keyshortcuts` value for all its keys, or `undefined`. Both take a built-in action or a [custom action](#custom-shortcuts) name, and must be used inside the player (for example in a `panel`):

```tsx
import { useAriaKeyShortcuts, useShortcutLabel } from '@infyn8/react/video-player'

function BookmarkButton () {
  const label = useShortcutLabel( 'bookmark' )
  return (
    <button aria-keyshortcuts={useAriaKeyShortcuts( 'bookmark' )} onClick={addBookmark}>
      Bookmark {label && <kbd>{label}</kbd>}
    </button>
  )
}
```

Outside React, `formatBinding( binding, platform )` and `toAriaKeyShortcuts( binding, platform )` convert a single binding; `platform` is `'mac'` or `'other'`.

## Shortcuts overlay

Press <kbd>?</kbd> (the `showShortcuts` action) to open a dialog listing every bound shortcut with its platform [labels](#shortcut-labels--accessibility). It groups them as **Playback**, **Seeking**, **Volume**, **Display** and **Chapters**, followed by [custom actions](#custom-shortcuts) under their `group`. A custom `group` with a built-in group's English name, such as `'Playback'`, joins that group, even when the group titles are [translated](./translations.md). Unbound actions are left out, and so is a group left empty.

The overlay renders inside the player, so it also works in fullscreen.

- It is a modal dialog (`role="dialog"`, `aria-modal="true"`) labelled by its title.
- Opening it moves focus to its close button, and <kbd>Tab</kbd> stays inside it.
- <kbd>Escape</kbd>, <kbd>?</kbd> again, the close button or a click on the backdrop closes it, and focus returns to where it was.
- Other shortcuts keep working while it is open, arrows and <kbd>Escape</kbd> included: the [ignored-key rule](#when-shortcuts-are-ignored) for dialogs makes an exception for this one.

Remove it by unbinding its action. While `showShortcuts` is unbound, or shortcuts are disabled, the overlay never opens:

```tsx
<VideoPlayer src="/video.mp4" keyboard={{ bindings: { showShortcuts: null } }} />
```

Restyle it with the `classes.shortcutsOverlay` entries (`root`, `dialog`, `header`, `title`, `closeButton`, `body`, `group`, `groupTitle`, `list`, `item`, `description`, `keys`, `key`) or these CSS variables:

| Variable | Default | Used for |
| --- | --- | --- |
| `--infyn8-shortcuts-backdrop` | `rgba(0, 0, 0, 0.5)` | Backdrop over the video. |
| `--infyn8-shortcuts-bg` | `rgba(20, 20, 20, 0.92)` | Dialog background. |
| `--infyn8-shortcuts-color` | `#fff` | Dialog text. |
| `--infyn8-shortcuts-key-bg` | `rgba(255, 255, 255, 0.12)` | Key caps. |
| `--infyn8-shortcuts-key-border` | `rgba(255, 255, 255, 0.3)` | Key cap borders. |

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
| `group` | `string` | `'Custom'` | Shortcuts overlay group. Without one, the action is listed under `strings.shortcutsGroupCustom`. |
| `repeat` | `boolean` | `false` | Run again while the key is held. |
| `preventDefault` | `boolean` | `true` | Call `preventDefault()` on the key event. |

- Actions merge by name across layers; the later layer replaces the whole action. Set a name to `null` to remove an action from an earlier layer.
- A name must not be a built-in action name such as `togglePlay`. Such an action is ignored and logged as an error; rebind built-ins with `bindings`.
- A custom action keeps its key over a built-in one (see [Conflicts](#conflicts)).
- Custom actions follow the same [rules for ignored keys](#when-shortcuts-are-ignored) and fire the same [`before:shortcut`](#cancel-or-intercept-a-shortcut), with `detail.action` set to the action name. Without `repeat: true` they run once per press, like toggles.
- A handler that throws is caught and logged as an error under `video-player:keyboard`; it never breaks the player.
- The [shortcuts overlay](#shortcuts-overlay) lists a custom action under its `group` with its `label`.
- Get a custom action's key label and `aria-keyshortcuts` value for your own buttons with `useShortcutLabel` and `useAriaKeyShortcuts`, see [In your own controls](#in-your-own-controls).

## Live example

This player adds <kbd>D</kbd> and <kbd>A</kbd> to the seek shortcuts, has a custom `bookmark` action on <kbd>B</kbd>, and logs every `before:shortcut`. Click it, then try <kbd>D</kbd>, <kbd>B</kbd> and <kbd>?</kbd>; the overlay lists the bookmark under **Notes**.

```tsx
import { useState } from 'react'
import { VideoPlayer, type KeyboardOptions } from '@infyn8/react/video-player'

const makeKeyboard = ( addBookmark: ( time: number ) => void ): KeyboardOptions => ( {
  bindings: {
    seekForward: ['ArrowRight', 'd'],
    seekBackward: ['ArrowLeft', 'a'],
  },
  actions: {
    bookmark: {
      keys: 'b',
      label: 'Add bookmark',
      group: 'Notes',
      handler: ( { player } ) => addBookmark( player.state.currentTime ),
    },
  },
} )

export default function Example () {
  const [bookmarks, setBookmarks] = useState<number[]>( [] )
  // Created once, so the options and their handler stay the same across renders.
  const [keyboard] = useState( () => makeKeyboard( ( time ) => setBookmarks( ( list ) => [...list, time] ) ) )

  return (
    <VideoPlayer
      src="/video.mp4"
      keyboard={keyboard}
      onBeforeShortcut={( e ) => console.log( `${e.detail.binding} → ${e.detail.action}` )}
    />
  )
}
```

<KeyboardShortcutsExample />
