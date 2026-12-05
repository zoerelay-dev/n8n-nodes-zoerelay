# Release and verification

1. Confirm the production ZoeRelay API supports the connector contract, verify the support and privacy links, and complete the n8n test evidence.
2. After owner authorization, create the public `zoerelay/n8n-nodes-zoerelay` GitHub repository and push the verified connector-only history. Confirm the npm package name and metadata match that repository.
3. Enable 2FA for the npm maintainer. In the npm package’s publishing settings, configure GitHub Actions Trusted Publishing with owner `zoerelay`, repository `n8n-nodes-zoerelay`, filename `publish.yml`, environment `npm`, and the direct publish permission. Configure the GitHub environment to require maintainer approval. If npm requires a package to exist before the OIDC binding can be created, follow n8n's GitHub Actions provenance instructions for the initial publication using a scoped npm credential, then switch to OIDC and revoke that credential.
4. Run CI. Create a version tag matching `package.json`, then dispatch **Publish to npm** on the tag once authorized. Check npm provenance refers to the tagged public GitHub commit.
5. Sign in to the [n8n Creator Portal](https://creators.n8n.io/nodes), choose **Add node**, and enter the exact npm package name. Attach the metadata and the verified test evidence. Ask for review once authorized.
6. Confirm verification and installation in n8n Cloud and self-hosted n8n. Update the ZoeRelay dashboard listing links and Cloud availability after that confirmation.

Technical references [n8n verification](https://docs.n8n.io/connect/create-nodes/build-your-node/reference/verification-guidelines/) · [n8n submission](https://docs.n8n.io/connect/create-nodes/deploy-your-node/submit-community-nodes/) · [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) · [npm provenance](https://docs.npmjs.com/generating-provenance-statements/).
