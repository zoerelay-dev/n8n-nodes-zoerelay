# Publishing ZoeRelay for n8n

Release `0.1.0` requires approval to expose the source repository and a separate approval to publish the npm package. The package expects the production ZoeRelay API to support its credential test, actions and signed trigger lifecycle.

## GitHub setup

1. Sign in as a maintainer with access to the `zoerelay` account or organization. After authorization, create an empty **public** repository named `n8n-nodes-zoerelay`. Use the audited source-only bundle as the repository history. The `repository.url` in `package.json` must match the final owner and repository, including case.
2. Enable GitHub Actions. Create an environment named `npm`, allow deployment from the approved version tags, and require a reviewer distinct from the requester where the repository settings allow it. Protect `main` and restrict creation or updates of release tags to release maintainers. Avoid installing optional apps with write access to this repository.
3. Push the approved source to `main`, confirm the CI run passes, and create `v0.1.0` on that exact commit. The publishing workflow is manual, uses the `npm` environment, and validates that its tag matches the package version.

## First version when the name has no npm package

1. Check the exact name at the public npm registry immediately before publication. A `404` means no package was visible at the time of the request. npm decides whether the name can be claimed when publishing.
2. Sign in to npm and enable two-factor authentication. If the package settings for Trusted Publishing are unavailable because the package does not exist, create a granular access token for **read and write (publish and stage)** with the shortest available expiry and **Bypass 2FA** for this noninteractive release. Choose a package-restricted token if npm offers the target. For a new unscoped name, selecting **All Packages** may be necessary. Use the dedicated maintainer account and **No access** for organization management.
3. Enter the token directly into the GitHub `npm` environment secret `NPM_BOOTSTRAP_TOKEN`. Keep it out of repository files, npm configuration, terminal arguments, CI logs and chat.
4. With publication authorized, run `Publish to npm` on `v0.1.0`, selecting `bootstrap`. The bootstrap step checks the tag and registry `404` again. It publishes the tested tarball from the GitHub-hosted runner with provenance.

```sh
gh workflow run publish.yml --repo zoerelay/n8n-nodes-zoerelay --ref v0.1.0 -f authentication=bootstrap
npm view n8n-nodes-zoerelay@0.1.0 version dist.integrity dist.attestations --json
```

Compare `dist.integrity` with the Actions pack step and verify that npm provenance points to the exact public commit, tag and GitHub Actions run. Test installation from npm in an isolated self-hosted instance. Remove `NPM_BOOTSTRAP_TOKEN` from GitHub and revoke it on npm immediately after the release or an abandoned attempt. If the workflow fails after sending the publish request, check npm for the version before any retry.

## Subsequent versions using OIDC

Open the package's npm settings and add a trusted publisher using these values.

| Setting | Value |
| --- | --- |
| Provider | GitHub Actions |
| Repository owner | `zoerelay` |
| Repository name | `n8n-nodes-zoerelay` |
| Workflow filename | `publish.yml` |
| Environment | `npm` |
| Allowed action | `npm publish` |

Create the binding within two days of the first **authorized** tokenless publish. npm expires an unvalidated binding after two days. The job uses a GitHub-hosted runner with `id-token: write` and npm `11.21.0`. Dispatch a new, approved version using `authentication=trusted`. npm generates provenance for the public package from its public source. After checking that release, set npm publishing access to require two-factor authentication and disallow tokens. Each published version is immutable. Use a new version for fixes.

## n8n Creator Portal

Sign in to the Creator Portal, choose **Add node** and enter `n8n-nodes-zoerelay`. Review the GitHub repository, npm version and provenance, support and privacy links, and attach the installation and workflow evidence if requested. Submit only after the owner approves. Once n8n verifies the package, confirm discovery and installation in both n8n Cloud and self-hosted n8n with verified community nodes enabled.

[n8n submission](https://docs.n8n.io/connect/create-nodes/deploy-your-node/submit-community-nodes/) · [n8n verification](https://docs.n8n.io/connect/create-nodes/build-your-node/reference/verification-guidelines/) · [npm tokens](https://docs.npmjs.com/creating-and-viewing-access-tokens/) · [npm provenance](https://docs.npmjs.com/generating-provenance-statements/) · [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)
