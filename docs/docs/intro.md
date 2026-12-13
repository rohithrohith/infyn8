---
sidebar_position: 1
title: Introduction
---

# Introduction

`@infyn8/react` is an open-source React package of highly customizable media components. This release ships the Video Player; an Audio Player and an Image renderer are planned.

The video player is **ejectable**: use it as a ready-made player, or take its parts and build your own layout. It supports the features a modern player needs:

- HLS streaming (via [hls.js](https://github.com/video-dev/hls.js))
- Chapters and timeline events
- Captions and transcripts
- Keyboard shortcuts
- [Accessible controls](./accessibility.md): every control has an accessible name and announces its state
- Picture-in-Picture, fullscreen and opt-in [casting](./casting.md)
- A typed event system and an imperative player instance (`ref`)

Each player keeps its own isolated state (Zustand), so you can render several players on one page without them interfering.

## Next steps

- [Install the package](./installation.mdx)
- [Render your first player](./quick-start.mdx)
