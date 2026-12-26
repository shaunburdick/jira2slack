# Security Policy

## Reporting a vulnerability

Please report security vulnerabilities privately using GitHub's private
vulnerability reporting form:

<https://github.com/shaunburdick/jira2slack/security/advisories/new>

Please do not open a public GitHub issue or pull request for a security
report.

When you report, please include as much of the following as you can:

- the version of `jira2slack` you used
- a description of the problem and the impact you observed
- a minimal example that reproduces it, including the input string passed to
  `toSlack` or `toJira`

## Scope

`jira2slack` has no runtime dependencies. The files shipped to npm are
`index.js` and `index.d.ts` (see `files` in `package.json`). Reports about
those files are the ones this policy covers.

## Supported versions

Only the latest published npm version is supported: security fixes, when
made, are released as a new npm version from `main` (see
`.github/workflows/publish.yml`); older published versions are not patched
separately.
