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

Testing is opt-in and not yet configured for this project.
