# AGENTS.md

Instructions for AI coding agents working in this project.

## What this is

`infyn8` (`@infyn8/react`) is an open-source React package providing highly customizable
Video Player, Audio Player, and Image renderer components. The video player is
ejectable and supports chapters, timeline events, captions, transcripts, and
other features expected of a modern player.

## Stack

- React 19 + TypeScript (strict mode)
- Zustand for isolated player state, React Context for composition
- SCSS for styling
- Vite for the local dev/demo app, `tsup` for building the publishable package
- ESLint (flat config) for linting, TypeDoc for API docs

## Project structure

- `src/components/` - primitive and common components
- `src/variants/` - pre-configured player variants (e.g. `VideoPlayer`, `AudioPlayer`)
- `src/core/` - core context and hooks
- `src/store/` - Zustand stores per player type
- `src/slots/` - composable layout slot components
- `src/types/`, `src/constants/`, `src/utilities/`, `src/styles/` - supporting code
- `src/index.ts` - the package's public API surface; only export what consumers should use

## Conventions

- No `any` types; use proper typing or `unknown`
- Functional components and hooks only
- Public API changes go through `src/index.ts`
- Keep player logic (state, DOM/media APIs) separate from presentation components
- No commented-out code or unused imports/exports

## Commands

- Dev/demo app: `npm run dev`
- Build the package: `npm run build`
- Build the demo app: `npm run build:demo`
- Lint: `npm run lint`
- Generate API docs: `npm run docs`
- Tests: `npm test` (once), `npm run test:watch`, `npm run test:coverage`

## Testing

- Vitest + @testing-library/react + jsdom. Test files live next to their source as `*.test.ts(x)`.
- Every change that adds or changes behaviour must add or update tests in the same commit.
- Framework-free modules (`src/shared/**`, `src/video-player/keyboard/**`, bindings, events):
  unit tests are required.
- React components: test behaviour through user actions (`userEvent`) and emitted events.
  No snapshot tests, no testing CSS.
- jsdom doesn't implement media playback: use the shared helper in `src/test/media.ts`
  (`installMediaStubs`, `setMediaState`, `dispatchMediaEvent`).
- Run `npm test` before committing.
