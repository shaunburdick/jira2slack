# jira2slack

Zero-runtime-dependency CommonJS library converting between JIRA markup and
Slack markup. The whole public API is two string-to-string functions in
`index.js`: `toSlack(jiraMD)` and `toJira(slackMD)`. `index.d.ts` carries
hand-written declarations for the same two functions; there is no build step,
no `src/`, and no tsconfig.

## Layout

- `index.js` — the implementation (regex replace chains) and the only runtime
  file shipped, together with `index.d.ts` (see `files` in `package.json`).
- `test.js` — tape suite at the repo root, 45 assertions with literal
  expected strings. It characterises the conversions; the tables in
  `README.md` document the same conversions, including which are lossy.
- `eslint.config.mjs` — flat config spreading the `js` layer of
  `eslint-config-shaunburdick`, plus scoped overrides explained below.
- `.github/workflows/test.yml` — on push/PR to `main`: Node 22.x/24.x/26.x
  matrix, `npm ci`, `npm test`.
- `.github/workflows/publish.yml` — on push to `main`: tests, then publishes
  to npm via JS-DevTools/npm-publish with GitHub Actions OIDC, Node 24, and
  its bundled npm CLI (checked against Node 22.14.0+ and npm 11.9.0+ floors;
  no npm CLI version is installed or pinned). The npm package must register
  trusted publisher owner `shaunburdick`, repo `jira2slack`, workflow filename
  `publish.yml`. It publishes only when the `package.json` version is not yet
  on npm. Merging a version bump to `main` is a release; do not bump the
  version unless the task asks.
- `CONTRIBUTING.md` — contributor setup and workflow (branch off `main`,
  failing test first, `npm test`, PR against `main`). Keep its commands in
  sync with the scripts in `package.json` and the checks above; the README's
  "Contributing" section is only a pointer to it.
- `SECURITY.md` — private security reporting via GitHub private
  vulnerability reporting
  (<https://github.com/shaunburdick/jira2slack/security/advisories/new>),
  the channel documented there; the maintainer enables the setting in the
  repo after this lands on `main`, so the form may 404 until then — do not
  revert the reporting instructions to the maintainer email in
  `package.json`. Keep the supported-versions line minimal: fixes ship as
  new npm releases from `main`.

## Setup and checks

Development tooling needs Node `^20.19.0 || ^22.13.0 || >=24` (eslint 10 and
eslint-config-shaunburdick 11 engines). The library code itself is plain
older-style JavaScript with no dependencies.

```sh
npm ci            # install from package-lock.json
npm test          # eslint . then node test.js (45 assertions)
npm run lint      # eslint .
npm run lint:fix  # eslint . --fix
npm run unit      # tape suite
npm audit         # must report 0 vulnerabilities
npm outdated      # must report no outdated direct dependencies
```

`npm test` currently prints 3 `security/detect-unsafe-regex` warnings for
`index.js` and still exits 0. Leave them: rewriting those regexes changes
conversion behaviour and needs its own change with tests, not a silent fix.

## Conventions

- Default branch is `main`. Never commit to it directly; branch off `main`
  and open a PR against `main` (CONTRIBUTING.md asks for a failing test
  first). A stale `origin/master` remote branch predates the rename to
  `main` — ignore it. There is no PR template, CODEOWNERS, or Dependabot
  config in this repo.
- CommonJS is intentional: no `"type": "module"` in `package.json`, entry
  consumed via `require()`. Converting to ESM is a breaking API change.
- The scoped rules in `eslint.config.mjs` exist for that reason and for the
  legacy conversion chains (`unicorn/prefer-module`,
  `unicorn/prefer-string-replace-all`, `unicorn/new-for-builtins`,
  `unicorn/no-negated-condition` on `index.js`), for the tape fixtures in
  `test.js` (root-level, so the shared config's test-file patterns miss it;
  repeated literals/URLs are the point of the fixture), and to exclude
  `index.d.ts` (hand-written, unlinted as under ESLint 9). Fix code rather
  than adding `eslint-disable` comments; change the config with a reason
  when a rule truly does not fit.
- Style comes from the shared config (`@stylistic` rules) and
  `.editorconfig`: 4-space indent, single quotes, semicolons. Run
  `npm run lint:fix` and review the diff.
- Keep `npm audit` at 0.
- GitHub Actions are pinned to full commit SHAs with a `# vX.Y.Z` comment;
  keep that style when updating them, and keep `permissions: contents: read`.
- When signatures change, update `index.js`, `index.d.ts`, the `README.md`
  conversion tables, and `test.js` together. Do not change existing test
  expectations to make an implementation change pass.
- Commit through `git-agent-commit` so the `Generated-By:` trailer is added.
