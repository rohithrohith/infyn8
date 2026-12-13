# Releasing

`@infyn8/react` is versioned with [Changesets](https://changesets.dev) and published to npm by
the [Release workflow](.github/workflows/release.yml) on every push to `main`:

- If `.changeset/` holds changesets, the workflow opens or updates a **"chore: version packages"**
  PR. That PR bumps `version` in `package.json`, writes `CHANGELOG.md` and deletes the used
  changesets.
- When that PR is merged, there are no changesets left. The workflow builds, runs
  `check:package` and publishes the new version to npm with provenance. It also pushes a git tag
  and creates a GitHub release.

Nothing is published until you merge a version PR.

## One-time setup

1. **npm**: the `infyn8` organisation must exist on npmjs.com and your account must be able to
   publish to it. Turn on 2FA for your account.
2. **Token**: on npmjs.com, go to *Access Tokens* > *Generate New Token* > *Granular Access
   Token*:
   - Permissions: *Read and write*, limited to the `@infyn8` scope (or to `@infyn8/react` once it
     exists).
   - Tick *Bypass two-factor authentication*, so CI can publish without an OTP.
   - Pick an expiry and note the date: the workflow fails when the token expires.
3. **GitHub secret**: in the repo, go to *Settings* > *Secrets and variables* > *Actions* > *New
   repository secret*. Name it `NPM_TOKEN` and paste the token.
4. **GitHub Actions permission**: under *Settings* > *Actions* > *General* > *Workflow
   permissions*, tick **Allow GitHub Actions to create and approve pull requests**. Without it the
   workflow can't open the version PR.

Provenance needs no extra setup: the workflow has `id-token: write` and `package.json` has
`publishConfig.provenance: true`. The npm page then shows a link to the commit and workflow run
that built the package.

### Later: trusted publishing instead of a token

Once the package exists on npm, you can drop the token. On npmjs.com open the package, go to
*Settings* > *Trusted Publisher* > *GitHub Actions*, and enter owner `rohithrohith`, repository
`infyn8` and workflow `release.yml`. Then delete the `NPM_TOKEN` secret and the `NODE_AUTH_TOKEN`
line in the workflow. npm then authenticates the workflow through OIDC (`id-token: write`, already
set). The first publish has to use the token, because a trusted publisher can only be set on a
package that already exists.

## Add a changeset in each PR

Every PR that changes what users get (a fix, a feature or a breaking change in `src/`,
`package.json` or the stylesheet) needs a changeset:

```sh
npx changeset
```

Pick the bump and write one or two lines for the changelog, written for users. This creates
`.changeset/<random-name>.md`, which you commit with the PR. You can edit the file afterwards.

| Bump | While on `0.x` | After `1.0.0` |
|------|----------------|---------------|
| `patch` | fixes, small additions | fixes |
| `minor` | breaking changes, larger features | new features |
| `major` | not used before 1.0 | breaking changes |

PRs that don't affect the package (docs, tests, CI, the playground) don't need a changeset. If a
reviewer asks for one anyway, `npx changeset --empty` adds one that bumps nothing.

## Cut a prerelease on `next`

Prereleases publish under the `next` dist-tag, so `npm i @infyn8/react` doesn't install them.
Only `npm i @infyn8/react@next` does.

1. On a branch from `main`, enter pre mode:
   ```sh
   npx changeset pre enter next
   ```
   This creates `.changeset/pre.json`. Commit it, open a PR and merge it.
2. The workflow opens a version PR with a prerelease version, for example `0.1.0-next.0`. Merge it:
   the workflow publishes that version with the `next` tag.
3. While in pre mode, each merged PR with a changeset gets a new version PR (`0.1.0-next.1`, ...).
   The changesets move to `.changeset/pre/` and are used again for the final release's changelog.
4. Check it in a fresh app:
   ```sh
   npm i @infyn8/react@next hls.js
   npm view @infyn8/react dist-tags
   ```

## Promote to `latest`

### Release the final version (normal path)

1. On a branch from `main`, leave pre mode:
   ```sh
   npx changeset pre exit
   ```
   Review the changesets in `.changeset/pre/`: they become the changelog of the final version.
   Delete any that only mattered between prereleases, then commit, open a PR and merge it.
2. The workflow opens a version PR for the final version (`0.1.0`). Merge it: the workflow
   publishes `0.1.0` with the `latest` tag.

### Move a dist-tag by hand

`npm dist-tag` moves a tag to a version that's already published. It doesn't publish or rebuild
anything, and it needs your npm login with 2FA, not CI:

```sh
npm view @infyn8/react dist-tags                     # where each tag points now
npm dist-tag add @infyn8/react@0.1.0 latest          # point latest at 0.1.0
npm dist-tag add @infyn8/react@0.1.0-next.2 next     # point next at a specific prerelease
```

Use this to roll `latest` back to an earlier version after a bad release, or to promote a version
that's already published. Don't point `latest` at a `-next` version: that version, and its
changelog, still has the prerelease number.

On the very first publish of a new package, npm sets `latest` too, even when the version was
published with `--tag next`, because a package always has a `latest` tag. So until `0.1.0` is
out, `latest` may point at `0.1.0-next.0`. That fixes itself when `0.1.0` is published.

## Publishing from your machine (emergency only)

Prefer the workflow: npm can only generate provenance in CI, so a local publish has none. If CI
can't publish, start from an up-to-date `main` whose version PR is already merged:

1. Remove `"provenance": true` from `publishConfig` in `package.json`. Don't commit this change:
   with it in place, npm refuses to publish outside CI.
2. Publish. `changeset publish` asks for your 2FA code and uses the `next` tag in pre mode:
   ```sh
   npm ci
   npm run release
   ```
3. Undo the `package.json` change and push the git tag that `changeset publish` created:
   `git checkout package.json && git push --tags`.

## If something goes wrong

- **No version PR appears**: check the workflow run, and check the Actions permission in
  [One-time setup](#one-time-setup).
- **Publish fails with 401/403/404**: the `NPM_TOKEN` is missing, expired or not allowed to
  publish to `@infyn8`.
- **Published a broken version**: publish a fix (preferred), or move `latest` back with
  `npm dist-tag add` and deprecate the bad version:
  `npm deprecate @infyn8/react@0.1.1 "Broken, use 0.1.2"`. npm only allows unpublishing within
  72 hours, and the same version number can never be published again.
