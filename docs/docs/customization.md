---
title: Customization overview
---

# Customization overview

The video player gives you seven ways to customize it, from small changes to building your own
controls. Six of them are options you pass through `configurePlayer()` for every player, or as a
prop on one `<VideoPlayer>`. The seventh replaces the built-in controls with your own.

| Option | What it changes | Guide |
| --- | --- | --- |
| `theme` | Colours, radii, fonts and sizes, as typed tokens for the `--infyn8-*` CSS variables | [Theming](./theming.mdx) |
| `classes` | Extra class names on any element, for your own CSS or a utility framework | [Class names](./theming.mdx#class-names) |
| `icons` | Any icon, by name | [Icons](./icons.md) |
| `strings` | Every label, tooltip, accessible name and menu text; translations | [Translations](./translations.md) |
| `layout` | Which controls show, where, and in what order; your own elements in the bars | [Layout](./layout.md) |
| `components` | Internal pieces such as the spinner, error screen and tooltips | [Component overrides](./components.md) |
| `controls={false}` + building blocks | Your own control bar, made from the exported controls and hooks | [Build your own controls](./custom-controls.mdx) |

```tsx
import { configurePlayer } from '@infyn8/react'
import { VideoPlayer } from '@infyn8/react/video-player'

function MySpinner () {
	return <div className="my-spinner" aria-hidden="true" />
}

// Every player: brand colour, a translated label, and only three buttons on the right.
configurePlayer( {
	theme: { accent: '#e11d48' },
	strings: { enterFullscreen: 'पूर्ण स्क्रीन' },
	layout: { controlsBar: { right: [['captions', 'settings', 'fullscreen']] } },
} )

// One player: its own accent and spinner. Everything else comes from configurePlayer().
<VideoPlayer src="/video.mp4" theme={{ accent: '#22c55e' }} components={{ Spinner: MySpinner }} />
```

## Which tool should I use?

Start with the lightest tool that does the job. Each one further down the table takes more code,
and gives you more of the player to maintain.

| I want to… | Use |
| --- | --- |
| Match my brand's colours, fonts or corner radius | [`theme`](./theming.mdx) |
| Change a colour or size there's no token for | [`classes`](./theming.mdx#class-names) or plain CSS on the `infyn8__*` classes |
| Style the player differently while it's playing, buffering, in fullscreen… | CSS on the [state attributes](./theming.mdx#state-attributes) |
| Style it with Tailwind or another utility framework | [`classes`](./theming.mdx#class-names) |
| Use my own icon set | [`icons`](./icons.md) |
| Translate the player, or reword a label | [`strings`](./translations.md) |
| Hide a control, or reorder the controls | [`layout`](./layout.md) |
| Move a control to the top bar | [`layout`](./layout.md#regions) |
| Add my own button next to the built-in ones | [`layout`](./layout.md#custom-button) |
| Show a different arrangement on small players | [`layout.narrow`](./layout.md#narrow-players) |
| Replace the spinner, error screen, start screen, tooltips or shortcuts dialog | [`components`](./components.md) |
| Build a completely different control bar | [`controls={false}`](./custom-controls.mdx) and the exported controls |
| Show the player's state in my own UI | [`useVideoPlayerState`](./player-state.md) |

## How the options combine

Every option resolves the same way: the built-in default, then `configurePlayer()`, then the
prop. The prop wins, and it only overrides the keys it sets:

| Option | The prop… |
| --- | --- |
| `theme` | replaces the tokens it sets |
| `classes` | **adds** its classes; the default and `configurePlayer()` classes stay |
| `icons` | replaces the icons it names |
| `strings` | replaces the keys it sets |
| `layout` | merges `enabled` flags key by key; a control group it sets replaces the whole group |
| `components` | replaces the components it names |

Repeated `configurePlayer()` calls layer the same way, except for `classes`: there, a later call
replaces the classes it sets instead of adding to them. Changes apply live, without a remount.
See [Configuration](./configuration.md) for the details.

No option or key starts with `on`. That prefix is kept for [events](./events.md).
