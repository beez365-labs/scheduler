# Releasing

For maintainers. `@beez365/scheduler-core` and `@beez365/scheduler-angular` always have the same version (decision 14, P6); `@beez365/scheduler-react` joins them in stage 5. Replaces the earlier `PUBLISHING.md`.

## Before a release

- The maintainer's pass with the [testing checklist](../testing/TESTING_CHECKLIST.md) is done on `main`.
- CI is green on `main`.

## Every release

1. On a branch, set the version everywhere at once:
   ```sh
   npm run version:set -- 0.3.0
   npm install
   ```
   This sets every package's version, Angular's dependency on the core, and `CORE_VERSION`. `npm install` updates the lock file.
2. In `CHANGELOG.md`, move the **Unreleased** entries under `## [0.3.0] - YYYY-MM-DD` and leave an empty **Unreleased** above it.
3. Open the pull request and merge it.
4. Tag the merge commit and push the tag:
   ```sh
   git checkout main && git pull
   git tag v0.3.0
   git push origin v0.3.0
   ```
5. The **release** workflow (`.github/workflows/release.yml`) checks that the tag, both versions, the core dependency, `CORE_VERSION` and the changelog agree. It builds and tests, then publishes the core and then Angular to npm with trusted publishing (provenance included). Finally it creates the GitHub release, with the changelog section as its notes and the demo bundle `scheduler-demo-<version>.zip` attached (`npm run bundle:demo` builds it locally).
6. Pin the new version on beez365.com: in the website's `src/data/tool-releases.json`, the tag and the demo bundle's SHA-256 (printed at the end of the workflow's last step). The demo and project page then follow it (decision 22).

## The first release only

npm trusted publishing can only be set up for a package that already exists, so the first version of each package is published by hand.

1. Do steps 1 to 3 above, but **don't push the tag yet**.
2. On your machine, signed in to npm with two-factor authentication on:
   ```sh
   git checkout main && git pull
   npm ci
   npm run build:core && npx ng build scheduler-angular
   npm login
   (cd packages/core && npm publish --access public)
   (cd dist/scheduler-angular && npm publish --access public)
   ```
   Publish the core first, because Angular depends on it.
3. On npmjs.com, for **each** package (Settings → Trusted publisher → GitHub Actions):
   - Organization or user: `beez365-labs`
   - Repository: `scheduler`
   - Workflow filename: `release.yml`
   - Environment: `npm`
4. Also for each package, under Settings → Publishing access, choose **Require two-factor authentication and disallow tokens**, so only the workflow and you can publish.
5. In the GitHub repository, create the environment `npm` (Settings → Environments). Add yourself as a required reviewer if every release should wait for your approval.
6. Push the tag (step 4 above). The workflow sees both packages are already on npm, skips publishing, and creates the GitHub release. From the next version on, it publishes too.

## After a release

- `npm view @beez365/scheduler-angular` shows the new version, with provenance.
- Install it in a fresh Angular app and show one view (`npm install @beez365/scheduler-angular @angular/cdk`).
