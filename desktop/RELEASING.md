# Civly Desktop — Release Guide

This document describes how to publish Civly desktop builds for Windows with
Tauri auto-update support.

## Channels and versioning

Civly uses [Semantic Versioning 2.0](https://semver.org/):

```text
MAJOR.MINOR.PATCH[-PRERELEASE]
```

Examples:

```text
0.2.0-beta.1   first beta for the 0.2.0 line
0.2.0-beta.2   next beta (never reuse beta.1)
0.2.0-rc.1     release candidate
0.2.0          stable
0.2.1          stable patch
```

Rules:

- Versions are **never reused** after publishing.
- Prerelease ordering follows SemVer: `alpha < beta < rc < stable`.
- Stable clients only receive stable releases.
- Beta clients only receive builds from the beta endpoint.
- Rollback is done by publishing a higher patch version, not by downgrading clients.

### Channels

| Channel | Git version examples | Auto-update endpoint baked into the app |
| --- | --- | --- |
| Stable | `0.2.0`, `0.2.1` | `https://reven-erlangga.github.io/civly/stable/latest.json` |
| Beta | `0.2.0-beta.1`, `0.2.0-rc.1` | `https://reven-erlangga.github.io/civly/beta/latest.json` |

The repository itself may remain private. The installer and `latest.json` for
each channel are published to the `gh-pages` branch and served publicly by
GitHub Pages. GitHub Releases are also created for traceability and artifacts.

## Signing

Tauri updater packages must be signed. The public key is stored in
`src-tauri/tauri.conf.json`. The corresponding private key must only exist in:

1. The maintainer's secure local backup, and
2. The GitHub Actions secret `TAURI_SIGNING_PRIVATE_KEY`.

Never commit the private key. If it is lost, existing installations cannot be
updated to builds signed with a different key; affected users must install the
new build manually once.

## Preparing a release

1. Update the version everywhere:

   ```bash
   node scripts/set-version.mjs 0.2.0-beta.1
   node scripts/set-version.mjs --check 0.2.0-beta.1
   ```

2. Run the relevant tests:

   ```bash
   pnpm test
   cd src-tauri && cargo test
   ```

3. Build the frontend and check bundle budgets:

   ```bash
   pnpm build
   pnpm check:bundle
   ```

4. Commit the version change.

5. Create and push the matching Git tag:

   ```bash
   git tag v0.2.0-beta.1
   git push origin main v0.2.0-beta.1
   ```

6. Watch the **Release Windows** GitHub Actions workflow.

## What the workflow publishes

For each version tag, CI:

1. Validates the SemVer tag and application version sync.
2. Builds the Windows NSIS installer with updater artifacts.
3. Uses the beta config overlay for prerelease versions.
4. Signs the updater artifact with `TAURI_SIGNING_PRIVATE_KEY`.
5. Creates a GitHub Release (prerelease for beta/rc, latest for stable).
6. Generates English release notes from the conventional commits since the
   previous tag and attaches them to the GitHub Release.
7. Generates a channel `latest.json` pointing to the public Pages installer.
8. Publishes the installer and manifest to GitHub Pages under
   `beta/` or `stable/`.

## Client update flow

1. The user manually installs the first public build for their channel.
2. Civly periodically checks its configured endpoint in the background.
3. If a newer compatible version exists, the user sees the update prompt.
4. After the user confirms, Civly downloads, verifies the signature, installs,
   and relaunches.

## Promoting beta to stable

1. Publish the final candidate as `0.2.0-rc.1` (or the next beta) and test it.
2. If accepted, bump the version to `0.2.0` with `set-version.mjs`.
3. Tag `v0.2.0` and push it.
4. Verify the stable endpoint serves version `0.2.0`.
5. Beta clients stay on the beta channel until a newer beta/rc is published;
   stable clients receive `0.2.0` through the stable endpoint.

## Troubleshooting a release

- **Workflow fails because secrets are missing:** add
  `TAURI_SIGNING_PRIVATE_KEY` to repository Actions secrets.
- **Updater says no updates:** verify that the public
  `latest.json` for the correct channel returns the expected `version`.
- **Signature verification fails:** the installer and `.sig` were mixed between
  builds. Republish a new patch/prerelease version; never reuse the old one.
- **Users are stuck on a bad build:** publish a higher patch or prerelease with
  the fix. Do not reuse the broken version number.
