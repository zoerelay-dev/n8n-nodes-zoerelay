import { NodeConnectionTypes } from 'n8n-workflow';
import type { IDataObject, IHookFunctions, INodeType, INodeTypeDescription, IWebhookFunctions, IWebhookResponseData } from 'n8n-workflow';
import { zoeRelayRequest } from './api';

const events = [
	{ name: 'Contact Created', value: 'customer.created' },
	{ name: 'Contact Updated', value: 'customer.updated' },
	{ name: 'Conversation Created', value: 'conversation.created' },
	{ name: 'Conversation Reopened', value: 'conversation.reopened' },
	{ name: 'Conversation Resolved', value: 'conversation.closed' },
	{ name: 'Customer Feedback Received', value: 'csat.submitted' },
	{ name: 'Message Created', value: 'message.created' },
	{ name: 'Ticket Assigned', value: 'ticket.assigned' },
	{ name: 'Ticket Created', value: 'ticket.created' },
	{ name: 'Ticket Priority Changed', value: 'ticket.priority_changed' },
	{ name: 'Ticket Reopened', value: 'ticket.reopened' },
	{ name: 'Ticket Resolved', value: 'ticket.resolved' },
	{ name: 'Ticket Updated', value: 'ticket.updated' },
];

const resolvedStatuses = ['CLOSED', 'RESOLVED'];
const updateFilters: Record<string, (record: IDataObject, fields: unknown[]) => boolean> = {
	'ticket.assigned': (record, fields) => fields.includes('assignedUserId') && Boolean(record.assignedUserId),
	'ticket.priority_changed': (_record, fields) => fields.includes('priority'),
	'ticket.reopened': (record, fields) => fields.includes('status') && record.status === 'OPEN'
		&& resolvedStatuses.includes(String(record.previousStatus)),
	'ticket.resolved': (record, fields) => fields.includes('status') && resolvedStatuses.includes(String(record.status))
		&& !resolvedStatuses.includes(String(record.previousStatus)),
};

function filterFor(event: string) {
	return Object.prototype.hasOwnProperty.call(updateFilters, event) ? updateFilters[event] : undefined;
}

function subscription(context: IHookFunctions) {
	const event = String(context.getNodeParameter('event'));
	return { url: context.getNodeWebhookUrl('default'), event: filterFor(event) ? 'ticket.updated' : event };
}

function matches(event: string, envelope: IDataObject) {
	const filter = filterFor(event);
	if (!filter) return envelope.type === event;
	const record = (envelope.data as IDataObject | undefined)?.object as IDataObject | undefined;
	return envelope.type === 'ticket.updated' && record
		&& filter(record, Array.isArray(record.changedFields) ? record.changedFields : []);
}

export class ZoeRelayTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'ZoeRelay Trigger',
		name: 'zoeRelayTrigger',
		icon: { light: 'file:zoerelay.svg', dark: 'file:zoerelay.svg' },
		group: ['trigger'],
		version: 1,
		description: 'Start a workflow when a signed ZoeRelay event arrives',
		defaults: { name: 'ZoeRelay Trigger' },
		subtitle: '={{$parameter["event"]}}',
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'zoeRelayApi', required: true }],
		webhooks: [{ name: 'default', httpMethod: 'POST', responseMode: 'onReceived', path: 'zoerelay' }],
		properties: [{
			displayName: 'Event', name: 'event', type: 'options', noDataExpression: true,
			options: events, default: 'ticket.created', required: true,
		}],
	};
	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				if (this.getMode() === 'manual') return false;
				const { data } = await zoeRelayRequest<{ data: { id: string | null } }>(this, '/n8n/subscriptions', { qs: subscription(this) });
				return Boolean(data.id);
			},
			async create(this: IHookFunctions): Promise<boolean> {
				await zoeRelayRequest(this, '/n8n/subscriptions', {
					method: 'PUT', body: { ...subscription(this), test: this.getMode() === 'manual' },
				});
				return true;
			},
			async delete(this: IHookFunctions): Promise<boolean> {
				const { data } = await zoeRelayRequest<{ data: { id: string | null } }>(this, '/n8n/subscriptions', { qs: subscription(this) });
				if (data.id) await zoeRelayRequest(this, `/n8n/subscriptions/${encodeURIComponent(data.id)}`, { method: 'DELETE' });
				return true;
			},
		},
	};
	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const request = this.getRequestObject();
		const eventId = request.headers['x-webhook-id'];
		const timestamp = request.headers['x-webhook-timestamp'];
		const signature = request.headers['x-webhook-signature'];
		if (typeof eventId !== 'string' || typeof timestamp !== 'string' || typeof signature !== 'string') {
			this.getResponseObject().status(401).end();
			return { noWebhookResponse: true };
		}
		try {
			const { data } = await zoeRelayRequest<{ data: { event: IDataObject | null } }>(this, '/n8n/deliveries/accept', {
				method: 'POST',
				body: { url: this.getWebhookResourceUrl('default'), eventId, timestamp, signature },
			});
			if (data.event && matches(String(this.getNodeParameter('event')), data.event)) {
				return { workflowData: [[{ json: data.event }]] };
			}
			this.getResponseObject().status(200).end();
			return { noWebhookResponse: true };
		} catch (error) {
			const status = Number(error.httpCode ?? error.statusCode);
			this.getResponseObject().status([400, 401, 403, 404].includes(status) ? status : 503).end();
			return { noWebhookResponse: true };
		}
	}
}
