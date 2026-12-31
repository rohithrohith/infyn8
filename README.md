# infyn8

A customizable, ejectable video player for React 19: HLS, chapters, captions, transcripts and typed events.

[![npm](https://img.shields.io/npm/v/@infyn8/react)](https://www.npmjs.com/package/@infyn8/react)
[![bundle size](https://img.shields.io/bundlejs/size/@infyn8/react?exports=VideoPlayer&label=bundle)](https://bundlejs.com/?q=@infyn8/react/video-player)
[![CI](https://github.com/rohithrohith/infyn8/actions/workflows/ci.yml/badge.svg)](https://github.com/rohithrohith/infyn8/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/@infyn8/react)](./LICENSE)

**[Docs](https://rohithrohith.github.io/infyn8/)** · **[Playground](https://rohithrohith.github.io/infyn8/playground)** · **[Changelog](./CHANGELOG.md)**

## Install

```sh
npm install @infyn8/react react@^19 react-dom@^19 zustand
```

For HLS (`.m3u8`) streams, also install the optional `hls.js` peer. It is loaded only for HLS sources (iPhone plays HLS natively and never loads it):

```sh
npm install hls.js
```

## Quick start

```tsx
import { VideoPlayer } from '@infyn8/react/video-player'
import '@infyn8/react/video-player/styles.css'

export default function App () {
	return (
		<VideoPlayer
			src="https://media.rohithravishankar.in/v1/video/Sintel/hls/master.m3u8"
			timelineData={{ chapters: [{ id: 'intro', title: 'Intro', startTime: 0, endTime: 30 }] }}
			onChapterChange={( e ) => console.log( e.detail.chapter?.title )}
		/>
	)
}
```

## Features

- HLS streaming through hls.js, loaded on demand, with a quality menu
- Chapters (including locked chapters), timeline events and thumbnail previews
- Captions, subtitles and an interactive transcript
- Keyboard shortcuts with configurable bindings and a shortcuts overlay
- Fullscreen, Picture-in-Picture and opt-in casting
- Typed events as props, a hook and on the player instance, with cancelable `before:*` events
- Imperative control through `ref` (`play`, `pause`, `seekTo`, ...)
- Ejectable: theme tokens, class overrides, custom icons, strings, layout and components
- Accessible controls, SSR-safe (`"use client"` entry), isolated state per player
- Tools without React: time, WebVTT/SRT and chapter helpers in `@infyn8/react/utils` (server-safe), and frame capture, spritesheets and poster picking in the browser with `@infyn8/react/media`

## Documentation

- [Installation](https://rohithrohith.github.io/infyn8/docs/installation)
- [Events](https://rohithrohith.github.io/infyn8/docs/events)
- [Keyboard shortcuts](https://rohithrohith.github.io/infyn8/docs/keyboard-shortcuts)
- [Customization](https://rohithrohith.github.io/infyn8/docs/customization) and [theming](https://rohithrohith.github.io/infyn8/docs/theming)
- [SSR & Next.js](https://rohithrohith.github.io/infyn8/docs/ssr)
- [Utilities](https://rohithrohith.github.io/infyn8/docs/utilities) and [media tools](https://rohithrohith.github.io/infyn8/docs/media-tools)
- [API reference](https://rohithrohith.github.io/infyn8/docs/api)

## Browser support

Current Chrome, Edge, Firefox and Safari, on desktop and mobile. HLS plays through hls.js, except on iPhone, which plays it natively. On iPhone, pass `playsInline` to keep playback (and the custom controls) inside the page. Details: [Browser support](https://rohithrohith.github.io/infyn8/docs/browser-support).

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) and [RELEASING.md](./RELEASING.md).

## License

[MIT](./LICENSE). The demo media used by the docs, the playground and the example above is not part of the package: Sintel © 2010 Blender Foundation, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · Elephants Dream © 2006 Blender Foundation / Netherlands Media Art Institute, [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) — [credits](https://media.rohithravishankar.in/v1/LICENSE.txt).

## Credits

Parts of this project are written with the help of [Claude Code](https://claude.com/claude-code). I'm happy to credit it here; commits just don't carry `Co-Authored-By` trailers.
