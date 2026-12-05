# ZoeRelay for n8n

Automate tickets, conversations, contacts, and Shopify commerce data in a ZoeRelay workspace. The package includes an action node, a signed webhook trigger, and a read-only product catalog node usable by an n8n AI Agent.

## Self-hosted installation

Use n8n 2.49.9 or a compatible later 2.x release. For the pre-release local tarball, run the following in the n8n service user’s environment and restart the n8n process. In Docker, make the tarball readable inside the container and install it on every node that loads the workflow, including workers.

```sh
mkdir -p ~/.n8n/nodes
cd ~/.n8n/nodes
npm install /absolute/path/n8n-nodes-zoerelay-0.1.0.tgz
```

If you configured a different n8n user folder, use its `nodes` directory. Enable community nodes according to your instance settings. Configure the public HTTPS webhook URL when running behind a reverse proxy.

## n8n Cloud

Cloud availability is pending n8n verification. After approval, an instance owner can allow verified community nodes and install ZoeRelay from the node panel. See the [n8n verified node installation guide](https://docs.n8n.io/integrations/community-nodes/installation-and-management/install-verified-community-nodes/).

## Connect your workspace

1. Open **Integrations → n8n** in ZoeRelay as a workspace owner or administrator.
2. Select the scopes your workflow needs and create an expiring token. Use a separate token for each n8n installation or workflow group.
3. In n8n select **ZoeRelay API**, paste the token, choose **ZoeRelay**, and run the credential test.
4. Save the credential and select it on every ZoeRelay node in the workflow.

A token is bound to one ZoeRelay workspace. Choose the appropriate credential when working across workspaces. Replace an expired token in n8n. Before replacing a trigger credential, unpublish its workflow, replace the token, and publish the workflow again. Revocation is available in the ZoeRelay integration dashboard.

## Actions and scopes

| Resource | Operations | Scopes |
| --- | --- | --- |
| Tickets | Create, Get, Get Many, Search, Update, Close, Reopen, Assign, Change Priority, Add Internal Note | `tickets:read` and/or `tickets:write`. Assignment dropdown additionally needs `agents:read`. |
| Conversations | Get, Get Many, Search, Resolve, Reopen | `conversations:read` or `conversations:close` |
| Messages | Get, Get Many and Search by conversation, Send | `messages:read` or `messages:write` |
| Contacts | Create or Update, Get, Get Many, Search, Update | `customers:read` or `customers:write` |
| Products | Get, Get Many, Search, Get Inventory Availability | `products:read` |
| Orders | Get, Get Many, Search by exact order number or external ID, Get Shipment Tracking, Get Customer Order History | `orders:read` |
| Analytics | Get Support Summary | `analytics:read` |
| AI | Classify Message | `ai:classify` |

Classify Message accepts up to 2,000 characters and returns an intent such as `ORDER_STATUS` or `PRODUCT_COMPARISON`. It uses ZoeRelay's rule-based classifier without retrieving customer records or invoking an external model. Supply only text authorized for processing. Review n8n's execution retention settings before processing support text.

Lists support a limit or cursor pagination. Each output item links to its originating input. Use an explicit idempotency key derived from the source event when reruns of separate executions must share a write. For multiple input items, supply a unique stable key for each logically distinct write.

Orders and tracking reflect the latest records available in the connected ZoeRelay workspace. Treat order reads as operator automations. Use the ZoeRelay Catalog node with a `products:read` credential for AI Agent product and inventory queries.

## Instant triggers

| Event | Additional scope |
| --- | --- |
| Ticket Created, Ticket Updated, Ticket Assigned, Ticket Priority Changed, Ticket Reopened, Ticket Resolved | `tickets:read` |
| Conversation Created, Conversation Resolved, Conversation Reopened, Customer Feedback Received | `conversations:read` |
| Contact Created, Contact Updated | `customers:read` |
| Message Created | `messages:read` |

Every trigger also needs `webhooks:write` and a plan with outbound webhooks. ZoeRelay creates a subscription when a workflow is published and disables it when unpublished. Test listeners use a temporary subscription. Event payloads use the `data.object` envelope and contain a stable event ID. The worker retries transient delivery failures. The receiver uses an atomic acceptance record to suppress duplicate delivery. Use idempotent downstream steps and review the n8n execution log for errors after acceptance.

The trigger can deliver to a public HTTPS n8n endpoint. For local QA, use the test backend’s isolated settings and a disposable credential.

## Templates and support

Import a workflow from [templates](./templates/README.md), select your credentials, and adapt the sample values before running it.

[ZoeRelay](https://zoerelay.com/) · [Support](mailto:contact@zoerelay.com) · [Privacy](https://zoerelay.com/privacy) · [Security](./SECURITY.md)
