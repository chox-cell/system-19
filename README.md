# System-19

[![CI](https://github.com/chox-cell/system-19/actions/workflows/release-oss.yml/badge.svg)](https://github.com/chox-cell/system-19/actions/workflows/release-oss.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

System-19 evaluates GitHub Pull Requests against deterministic repository policy. It publishes an **APPROVE**, **REVISE**, or **BLOCK** decision with findings, suggested fixes, and a JSON audit artifact. The same engine can review artifacts from OpenClaw, LangGraph, AutoGen, and CrewAI.

## Try it locally

With Node.js 24 and npm:

```bash
npm ci
npm test
npm run review:fixture -- safe-refactor.json
npm run review:fixture -- db-without-migration.json
```

The examples show an approved change and a schema change that requires a migration.

## Install on GitHub

Create `.github/workflows/system-19.yml` in the repository to review. Replace `SYSTEM19_RELEASE_SHA` with the full commit SHA of a System-19 release that contains the composite action.

```yaml
name: System-19
on:
  pull_request_target:
    types: [opened, synchronize, reopened, ready_for_review]
permissions:
  contents: read
  checks: write
  pull-requests: write
concurrency:
  group: system-19-${{ github.event.pull_request.number }}
  cancel-in-progress: true
jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.pull_request.base.sha }}
          persist-credentials: false
      - uses: chox-cell/system-19@SYSTEM19_RELEASE_SHA
        id: system19
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          mode: observe
      - uses: actions/upload-artifact@v4
        if: always() && steps.system19.outputs.artifact-path != ''
        with:
          name: system-19-audit
          path: ${{ steps.system19.outputs.artifact-path }}
```

This privileged workflow checks out the **base commit**. Keep it separate from CI that builds or runs untrusted PR code. System-19 obtains PR patches through the GitHub API and uses `.system19.yml` from the checked-out base commit. See the [example policy](.system19.yml).

## Observe before enforcing

- **Observe** publishes `System-19 / observe` with an advisory decision. Collect feedback on findings before requiring a merge check.
- **Enforce** publishes `System-19 / enforce`. Only **APPROVE** succeeds. Missing test evidence and incomplete patches block enforcement, including files for which GitHub returns no patch. Configure `test-checks` as a newline-delimited list of exact GitHub Actions check names, or pass `test-status` from trusted orchestration for the same head SHA. Rerun the review after CI finishes if it started before CI completed. Keep independently required CI checks in your branch ruleset.
- An explicit workflow mode takes precedence over `strictMode` in the config. Without an explicit mode, `strictMode: true` selects enforcement.

The engine blocks on a critical finding or two high findings, and requests revision for a single high finding. Otherwise it compares the Blessing Score against the configured thresholds. Credential and schema rules use patch heuristics. A passing result means the configured checks passed for the available evidence.

See the [pilot and release checklist](docs/pilot.md) before enabling enforcement across a team.

## Project links

- [Contribution guide](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Adapter SDK](docs/sdk/adapter-sdk.md)
