# Pilot and release checklist

## Verify the release

1. Run `npm ci`, `npm run build`, and `npm test`. Tag the reviewed source commit and use its full SHA in a separate repository.
2. Open one clean PR, one PR that yields a high finding, and one that yields a critical finding. Verify the decision, head SHA, line references, comment, and audit output. Repeat with a PR from a fork and after a new commit arrives.
3. In a sandbox ruleset require `System-19 / enforce`. After the intended CI checks finish on the head SHA, verify that APPROVE permits merging and REVISE and BLOCK prevent it. Also verify pending, failed, and missing CI evidence, and a file without a patch.
4. Record the tested release SHA, workflow run links, setup time, and expected behavior for any unsupported case.

## Run an opt-in pilot

Start three repositories in observe mode and review about 100 PRs together. Choose repositories with authorization, billing, or database changes where the owners can judge whether findings warrant action. Keep original patches and any sensitive data in the repository where they belong.

For each sampled PR record the release SHA, decision, rule IDs, whether maintainers agreed, remediation time, and any issue the policy missed. Count meaningful findings, disputed findings, blocked work with no valid finding, and errors separately. Also record how many repositories keep the review enabled after the pilot.

Enable a required review check only where repository owners accept the expected false-block behavior. Use the organization's approved ruleset bypass process for exceptions and record the reason.

## Publish the results

With the participants' consent, publish an anonymized account of setup time, observed findings, and limitations. Capture a short demo from a clean repository showing installation, one actionable decision, and the decision after the fix. Update the changelog with changes to policy behavior, configuration, and check names.
