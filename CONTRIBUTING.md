# Contributing

Thanks for helping with `jira2slack`, a zero-runtime-dependency CommonJS
library that converts between JIRA markup and Slack markup. The whole public
API is two string-to-string functions in `index.js`: `toSlack(jiraMD)` and
`toJira(slackMD)`. `index.d.ts` carries hand-written declarations for the
same two functions. There is no build step.

## Prerequisites

Development tooling needs Node `^20.19.0 || ^22.13.0 || >=24` (the engines
required by eslint 10 and eslint-config-shaunburdick 11). The library code
itself is plain older-style JavaScript with no dependencies and is consumed
via `require()`. Converting to ESM would be a breaking API change, so please
don't do it.

Install the development dependencies from the lockfile:

```sh
npm ci
```

## Making a change

1. Branch off `main`. Never commit directly to `main`; open a pull request
   against `main` when the change is ready.
2. For a behaviour change, add a failing test first in `test.js` (the tape
   suite at the repo root, 59 assertions with literal expected strings) and
   run `npm test` to see it fail. Don't change existing test expectations to
   make an implementation change pass.
3. Make the change in `index.js`. Keep it CommonJS to match the existing
   entry point.
4. If a function signature changes, update `index.js`, `index.d.ts`, the
   conversion tables in `README.md`, and `test.js` together.
5. Run `npm run lint:fix` and review the diff. Style comes from the shared
   config (`eslint-config-shaunburdick`) and `.editorconfig`: 4-space
   indent, single quotes, semicolons. Fix code rather than adding
   `eslint-disable` comments; change `eslint.config.mjs` only with a reason
   when a rule truly does not fit.
6. Run `npm test` to see the tests pass, and keep going until they do.
   `npm test` runs `eslint .` and then the tape suite (`npm run unit` runs
   the tape suite on its own). It currently prints 3
   `security/detect-unsafe-regex` warnings for `index.js` and still exits 0;
   leave those warnings alone, as rewriting those regexes changes conversion
   behaviour and needs its own change with tests.
7. Update the documentation to reflect any changes.
8. Push to your fork and submit a pull request against `main`.

There is no PR template, CODEOWNERS, or Dependabot config in this repo.

## What CI checks

`.github/workflows/test.yml` runs on push and on pull requests to `main`:
a Node 22.x / 24.x / 26.x matrix, `npm ci`, then `npm test`.

## Versioning

Don't bump the version in `package.json` unless the task asks you to.
Merging a version bump to `main` is a release:
`.github/workflows/publish.yml` tests the package and publishes it to npm
only when the `package.json` version is not yet on npm.

## Reporting bugs and security issues

For ordinary bugs, please open an issue at
https://github.com/shaunburdick/jira2slack/issues

For a security vulnerability, please do not open a public issue. See
[SECURITY.md](SECURITY.md) for how to report it privately.
