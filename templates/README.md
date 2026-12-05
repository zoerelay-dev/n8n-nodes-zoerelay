# Workflow templates

Import the JSON file in n8n, select a ZoeRelay API credential on each ZoeRelay node, and replace synthetic search terms with a real order number, SKU, or record. Before publishing a trigger template use **Listen for test event** and produce the matching event in ZoeRelay.

| Template | Use |
| --- | --- |
| [Review newly created support tickets](./ticket-triage.json) | Review newly created support tickets |
| [Update and annotate a support ticket](./ticket-update.json) | Update and annotate a support ticket |
| [Prepare a new conversation for an intake log](./conversation-intake.json) | Prepare a new conversation for an intake log |
| [Prepare a contact record for CRM synchronization](./contact-sync.json) | Prepare a contact record for CRM synchronization |
| [Prepare a message event for the support team](./message-event.json) | Prepare a message event for the support team |
| [Prepare customer feedback for review](./customer-feedback.json) | Prepare customer feedback for review |
| [Look up Shopify shipment tracking](./shopify-shipment.json) | Look up Shopify shipment tracking |
| [Check catalog inventory by product SKU](./catalog-inventory.json) | Check catalog inventory by product SKU |
| [Create a ticket from normalized intake fields](./create-ticket.json) | Create a ticket from normalized intake fields |
| [Prepare a daily support summary](./daily-summary.json) | Prepare a daily support summary |

Alert, CRM, and summary templates provide mapped output ready to connect to your destination. Add the Slack, Google Sheets, CRM, or email credential from your own n8n instance where applicable.
