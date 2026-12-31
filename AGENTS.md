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
- Vite for the local dev player page, `tsdown` for building the publishable package (per-module output)
- Docusaurus for the docs site (`docs/`), which also hosts the playground
- ESLint (flat config) for linting, TypeDoc for API docs

## Project structure

- `src/components/` - primitive and common components
- `src/core/` - core hooks and the `VideoPlayer` component
- `src/contexts/` - React contexts
- `src/store/` - Zustand stores per player type
- `src/video-player/` - the `@infyn8/react/video-player` entry: instance, events, keyboard, bindings, layout
- `src/shared/` - framework-free helpers
- `src/types/`, `src/constants/`, `src/utilities/`, `src/styles/` - supporting code
- `src/test/` - test setup and helpers
- `src/dev/` - the Vite dev page (`index.html`): a bare `VideoPlayer` with the shipped stylesheet; not in the package
- `docs/src/playground/sources.ts` - the hosted sample media (with each film's licence credit) used by the playground and the docs; the dev page uses the same host
- `docs/` - the Docusaurus site; `docs/src/playground/` is the playground served at `/playground`
- `src/index.ts` - the package's public API surface; only export what consumers should use

## Conventions

- No `any` types; use proper typing or `unknown`
- Functional components and hooks only
- Public API changes go through `src/index.ts`
- Keep player logic (state, DOM/media APIs) separate from presentation components
- No commented-out code or unused imports/exports

## Commands

- Dev player page: `npm run dev`
- Docs site with the playground: `npm run docs:dev`, then open `/playground`
- Build the package: `npm run build`
- Build the docs site: `npm run docs:build`
- Lint: `npm run lint`
- Typecheck: `npm run typecheck` (library), `npm --prefix docs run typecheck` (docs site)
- Generate API docs: `npm run docs`
- Tests: `npm test` (once), `npm run test:watch`, `npm run test:coverage`
- Changeset for a user-facing change: `npx changeset` (see `RELEASING.md`)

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
