# Releasing

For maintainers. The core, Angular and React packages always have the same version (decision 14, P6). Replaces the earlier `PUBLISHING.md`.

## Before a release

- The maintainer's pass with the [testing checklist](../testing/TESTING_CHECKLIST.md) is done on `main`.
- CI is green on `main`.

## Every release

1. On a branch, set the version everywhere at once:
   ```sh
   npm run version:set -- 0.4.0
   npm install
   ```
   This sets every package's version, the dependency of Angular and React on the core, and `CORE_VERSION`. `npm install` updates the lock file.
2. In `CHANGELOG.md`, move the **Unreleased** entries under `## [0.4.0] - YYYY-MM-DD` and leave an empty **Unreleased** above it.
3. Open the pull request and merge it.
4. Tag the merge commit and push the tag:
   ```sh
   git checkout main && git pull
   git tag v0.4.0
   git push origin v0.4.0
   ```
5. The **release** workflow (`.github/workflows/release.yml`) checks that the tag, all versions, the core dependencies, `CORE_VERSION` and the changelog agree. It builds and tests, then publishes the core, Angular and React to npm with trusted publishing (provenance included). Finally it creates the GitHub release, with the changelog section as its notes and the demo bundles attached: `scheduler-demo-<version>.zip` (Angular, `npm run bundle:demo`) and `scheduler-demo-react-<version>.zip` (`npm run bundle:react-demo`). Each has the licence texts of everything in it, in `LICENSES.txt`.
6. Pin the new version on beez365.com: in the website's `src/data/tool-releases.json`, the tag and the demo bundle's SHA-256 (printed at the end of the workflow's last step). The demo and project page then follow it (decision 22).

## The first version of a new package

npm trusted publishing can only be set up for a package that already exists, so the first version of each package is published by hand. Do it **after** the release workflow, so the core with the same version is already on npm. The workflow skips a package that npm doesn't know yet, and says so.

1. Wait until `npm view @beez365/scheduler-core version` shows the new version. It can take some minutes.
2. On your machine, on the release's tag, with two-factor authentication on (this example is for React):
   ```sh
   git checkout main && git pull
   git checkout v0.4.0
   npm ci
   npm run build:core && npm run build:react
   npm login
   (cd packages/react && npm publish --access public)
   git checkout main
   ```
3. On npmjs.com, for the package, under Settings → Publishing access, choose **Require two-factor authentication and disallow tokens**.
4. **When its next release is ready, not before,** connect the package (Settings → Trusted publisher → GitHub Actions). npm removes a new connection that isn't used within two days.
   - Organization or user: `beez365-labs`
   - Repository: `scheduler`
   - Workflow filename: `release.yml`
   - Environment: `npm`
   - Tick **`npm publish`**

## After a release

- `npm view @beez365/scheduler-angular` and `npm view @beez365/scheduler-react` show the new version, with provenance (not for a version published by hand).
- Install it in a fresh Angular app and show one view (`npm install @beez365/scheduler-angular @angular/cdk`), and in a fresh React app (`npm install @beez365/scheduler-react`).
