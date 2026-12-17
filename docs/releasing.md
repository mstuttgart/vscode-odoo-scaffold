# Releasing Odoo Scaffold

## Validate first

After the workflow is merged, open **Actions → Release → Run workflow**.
Select **main**, leave **tag** empty and keep **publish** unchecked.
The build tests the dispatched commit and packages it without production
approval or Marketplace access. Pushes and tags never start Release.

Download **odoo-scaffold-VERSION** from the run within 14 days. Extract the
artifact ZIP and compare the VSIX SHA-256 with the build summary. On Linux,
run `sha256sum *.vsix` and `unzip -l *.vsix` in the extracted directory.
Check the manifest, compiled modules, license, documentation and images.
For local release checks run `python3 -B -m unittest discover -s .github/scripts`.

## Prepare and approve a release

1. Review the version in package.json, package-lock.json and the changelog
   through a PR. Merge it and validate main. Use three decimal components
   without leading zeros, prerelease suffixes or build metadata.
2. As a separate authorized release operation, tag that exact main commit
   with v followed by the version and push the tag. Both lightweight and
   annotated tags work. Run Release on main with the tag and publish unchecked
   to check the exact tag reference and its underlying commit. If main advances
   before dispatch, stop and review the release plan. Do not move a released tag.
3. For a real release only, dispatch again on main with the tag and **publish**
   checked. This run builds its own artifact. Review this run's summary and
   VSIX before selecting **Review deployments → production → Approve and deploy**.
   Reject unexpected changes. The approved job verifies the downloaded bytes
   against the build digest and publishes that file without rebuilding.

## Trust and recovery

In GitHub Settings → Environments, restrict production to main and require
reviewers. Disable protection bypass where available. Confirm the Marketplace
Trusted Publishing policy for publisher mstuttgart, GitHub owner mstuttgart,
repository vscode-odoo-scaffold, workflow publish.yml and environment production.
Keep the filename stable. Only the publish job can request a GitHub OIDC token.
Marketplace verifies the workflow identity, so after successful migration the
old PAT can be retired separately after checking for other consumers.

For failures, inspect the first failing step and the build summary. Check the
tag, dispatched SHA, version and artifact expiry. The approval check reads the
public GitHub run review history. Missing approval, API errors or rate limits
block publishing. Check the environment rules and API availability. For OIDC
errors compare the policy fields above. Never log tokens. For digest failures
discard the artifact and investigate before starting a fresh validation.

If upload may have succeeded, check the publisher portal and wait for Marketplace
processing before retrying. If the version is present, do not resubmit it.
Investigate validation errors and prepare a new version for corrections.
Only retry a confirmed absent version after resolving the cause and obtaining
fresh approval.
