# Contributing

Thanks for helping with infyn8. [AGENTS.md](AGENTS.md) describes the project structure and
conventions in more detail; this page covers what you need to send a change.

## Setup
Use Node 22 or newer.
```sh
npm install
npm --prefix docs install
```

## Running it
- `npm run dev`: the dev page, a bare `VideoPlayer` with the shipped stylesheet.
- `npm run docs:dev`: the docs site; the playground is at `/playground`.

## Checks
Run these before you open a pull request. CI runs them too.
```sh
npm test
npm run lint
npm run typecheck
npm --prefix docs run typecheck
npm run build
npm run check:package
npm run size
npm run check:types-public
npm run docs:build
```

`npm run smoke` packs the package, installs it into the Vite and Next.js apps in
`scripts/smoke/` and builds them. It takes a few minutes; CI runs it on pull requests. Run it
when you change the build, `package.json` or the public types. `npm run smoke -- next-app` runs
one app.

## Tests
- Vitest, Testing Library and jsdom. Tests live next to their source as `*.test.ts(x)`.
- A change that adds or changes behaviour adds or updates tests in the same commit.
- Test components through user actions (`userEvent`) and emitted events. No snapshot tests, no
  tests of CSS.
- jsdom can't play media: use the helpers in `src/test/media.ts`.

## Code
- TypeScript strict mode, no `any`.
- Functional components and hooks only.
- The public API is what `src/index.ts` and `src/video-player/index.ts` export. Only export what
  consumers should use.
- No commented-out code, unused imports or unused exports.

## Commits
One change per commit, with a [Conventional Commits](https://www.conventionalcommits.org/) message:
`type(area): summary`, for example `fix(timeline): keep the preview inside the player`.

## Changesets
If your change affects what users get (a fix, a feature or a breaking change in the package), run
`npx changeset` and commit the file it creates. It sets the version bump and the changelog entry.
Docs, tests and CI changes don't need one. [RELEASING.md](RELEASING.md) explains how releases
are made.

## Licence
By contributing you agree that your contributions are licensed under the [MIT licence](LICENSE).
The sample media used by the dev page, the docs and the playground is hosted at
`https://media.rohithravishankar.in/v1/` and has its own licence: see
[LICENSE.txt](https://media.rohithravishankar.in/v1/LICENSE.txt).
