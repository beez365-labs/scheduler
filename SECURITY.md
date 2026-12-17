# Security policy

## Supported versions

Only the latest released version of `@beez365/scheduler-angular` receives security fixes. The package is pre-1.0, so fixes are released as a new minor or patch version.

## Reporting a vulnerability

Please **do not** open a public issue for a security problem.

Report it privately through GitHub instead: open the repository's **Security** tab and choose **Report a vulnerability**. Include:

- the version you are using
- what the problem is and what an attacker could do with it
- the steps to reproduce it, or a minimal example

We will acknowledge your report within five working days, keep you informed while we work on a fix, and credit you in the release notes if you would like.

## Scope

The scheduler is a front-end component: it renders the events your application gives it and emits the changes users make. Your application is responsible for authenticating users, authorising changes and validating events on the server. Reports about those responsibilities are out of scope, but we welcome reports about anything in the component itself, such as unsafe rendering of event text.
