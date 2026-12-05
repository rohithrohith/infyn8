---
title: Configuration
---

# Configuration

Every setting a player uses comes from three layers, applied in this order:

```
built-in defaults  ←  configurePlayer()  ←  props
```

Each layer overrides the one before it. `configurePlayer()` sets values for every player on
the page; a prop on one `<VideoPlayer>` overrides that value for that player only.

```tsx
import { configurePlayer } from '@infyn8/react'
import { VideoPlayer } from '@infyn8/react/video-player'

// Every player: 5 s seek steps, controls hide after 3 s.
configurePlayer( { seekStep: 5, controlsHideDelay: 3000 } )

// This player keeps the 5 s step, but its controls never hide.
<VideoPlayer src="/video.mp4" controlsHideDelay={0} />
```

Object settings (`options`, `editOptions`, `defaults`, [`preview`](./quick-start.mdx#timeline-preview), `classes`, `theme`,
[`icons`](./icons.md), [`strings`](./translations.md), [`components`](./components.md), `keyboard`) merge key by key, so a prop only overrides the keys it sets. Repeated
`configurePlayer()` calls merge the same way. `classes` differs in one way: the prop's classes
are added to the `configurePlayer()` ones and the defaults instead of replacing them (see
[Class names](./theming.mdx#class-names)). [`layout`](./layout.md) merges its `enabled` flags
the same way, but each control group it sets replaces the one below it. A repeated
`configurePlayer()` call replaces `preview` as a whole instead of merging it.

## Changes apply live

Players read the configuration live, so changes take effect without remounting:

- **`configurePlayer()` after a player has mounted** updates that player right away. Props
  still win: a value the player sets through a prop stays as it is.
- **Changing a prop** updates the player on the next render.
- **Removing a prop** falls back to the `configurePlayer()` value, or the built-in default if
  there is none.

Props are compared by content, so passing a new inline object with the same values on every
render (`options={{ volume: false }}`) does not re-apply anything.
