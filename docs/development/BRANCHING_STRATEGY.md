# Branching strategy

## How changes reach `main`

`main` is always releasable. Nothing is committed to it directly: every change arrives through a pull request.

1. **Branch from the latest `main`**, named for what the change does:
   - `feat/…` for a new feature, for example `feat/keyboard-navigation`
   - `fix/…` for a bug fix
   - `docs/…` for documentation only
   - `chore/…` for upgrades, tooling and clean-up
2. **Open a pull request against `main`.** Outside contributors work from a fork, as described in [CONTRIBUTING.md](../../CONTRIBUTING.md).
3. **CI must pass**: the library builds, its tests pass, the demo builds and the package packs.
4. **A maintainer reviews and merges.** The branch is then deleted.

## Rules that keep this simple

- **Base every pull request on `main`.** Don't stack a pull request on another unmerged branch: if the lower one is merged first while its branch still exists, GitHub leaves the upper one pointing at that branch and its changes never reach `main`.
- **One topic per pull request.** An upgrade, a rename and a feature are three pull requests, not one.
- **Keep branches short-lived.** A branch that falls far behind `main` is cheaper to recreate than to rebase.
- **Experiments are fine on a branch, but record the decision and delete the branch** once the experiment is over.

## Releases

Releases are tagged from `main` (`v0.2.0`, `v0.2.1`, …) and published to npm from the tag. Versions follow [Semantic Versioning](https://semver.org/); until 1.0, a minor version may change the public API, and the [changelog](../../CHANGELOG.md) says so.
