import type { IDataObject, INodeProperties } from 'n8n-workflow';

type Field = {
	name: string;
	label: string;
	target?: 'query' | 'body';
	choices?: string[];
	required?: boolean;
	agentList?: boolean;
};

type Operation = {
	id: string;
	label: string;
	action: string;
	path: string;
	method?: 'POST' | 'PATCH';
	readOnly?: true;
	paged?: boolean;
	fields?: Field[];
	body?: IDataObject;
	project?: string[];
};

export type Resource = { id: string; label: string; operations: Operation[] };

const field = (name: string, label: string, required = true): Field => ({ name, label, required });
const input = (name: string, label: string, target: 'query' | 'body', choices?: string[], required = false): Field =>
	({ name, label, target, choices, required });
const item = (name: string, label: string, path: string, key: string): Operation =>
	({ id: 'get', label: 'Get', action: `Get a ${name}`, path, fields: [field(key, label)] });
const list = (name: string, path: string, fields: Field[] = []): Operation =>
	({ id: 'getMany', label: 'Get Many', action: `Get many ${name}`, path, paged: true, fields });
const search = (name: string, path: string): Operation =>
	({ id: 'search', label: 'Search', action: `Search ${name}`, path, paged: true, fields: [input('search', 'Search Term', 'query', undefined, true)] });
const status = ['OPEN', 'PENDING', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'];
const priority = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];
const ticket = field('ticketId', 'Ticket ID');
const conversation = field('conversationId', 'Conversation ID');
const contact = field('customerId', 'Contact ID');
const product = field('productId', 'Product ID');
const order = field('orderId', 'Order ID');
const assignee: Field = { ...input('assignedUserId', 'Assignee', 'body', undefined, true), agentList: true };
const contactFields = [
	input('email', 'Email', 'body'), input('name', 'Name', 'body'),
	input('phone', 'Phone', 'body'), input('externalId', 'External ID', 'body'),
];

export const resources: Resource[] = [
	{ id: 'ticket', label: 'Ticket', operations: [
		{ id: 'create', label: 'Create', action: 'Create a ticket', path: '/tickets', method: 'POST', fields: [
			input('title', 'Title', 'body', undefined, true), input('description', 'Description', 'body'),
			input('priority', 'Priority', 'body', priority), input('customerId', 'Contact ID', 'body'),
			input('conversationId', 'Conversation ID', 'body'),
		] },
		item('ticket', 'Ticket ID', '/tickets/{ticketId}', 'ticketId'),
		list('tickets', '/tickets', [input('status', 'Status', 'query', status)]),
		search('tickets', '/tickets'),
		{ id: 'update', label: 'Update', action: 'Update a ticket', path: '/tickets/{ticketId}', method: 'PATCH', fields: [
			ticket, input('title', 'Title', 'body'), input('description', 'Description', 'body'),
			input('status', 'Status', 'body', status), input('priority', 'Priority', 'body', priority),
			input('category', 'Category', 'body'), input('dueAt', 'Due At', 'body'),
		] },
		{ id: 'close', label: 'Close', action: 'Close a ticket', path: '/tickets/{ticketId}', method: 'PATCH', fields: [ticket], body: { status: 'CLOSED' } },
		{ id: 'reopen', label: 'Reopen', action: 'Reopen a ticket', path: '/tickets/{ticketId}', method: 'PATCH', fields: [ticket], body: { status: 'OPEN' } },
		{ id: 'assign', label: 'Assign', action: 'Assign a ticket', path: '/tickets/{ticketId}', method: 'PATCH', fields: [ticket, assignee] },
		{ id: 'changePriority', label: 'Change Priority', action: 'Change ticket priority', path: '/tickets/{ticketId}', method: 'PATCH', fields: [ticket, input('priority', 'Priority', 'body', priority, true)] },
		{ id: 'addNote', label: 'Add Internal Note', action: 'Add an internal ticket note', path: '/tickets/{ticketId}/comments', method: 'POST', fields: [ticket, input('body', 'Note', 'body', undefined, true)] },
	] },
	{ id: 'conversation', label: 'Conversation', operations: [
		item('conversation', 'Conversation ID', '/conversations/{conversationId}', 'conversationId'),
		list('conversations', '/conversations', [
			input('status', 'Status', 'query', ['OPEN', 'CLOSED', 'NEEDS_HUMAN']),
			input('customerId', 'Contact ID', 'query'), input('channel', 'Channel', 'query'),
			input('tag', 'Tag Name', 'query'), input('updatedAfter', 'Updated After', 'query'),
		]),
		search('conversations', '/conversations'),
		{ id: 'resolve', label: 'Resolve', action: 'Resolve a conversation', path: '/conversations/{conversationId}/close', method: 'POST', fields: [conversation] },
		{ id: 'reopen', label: 'Reopen', action: 'Reopen a conversation', path: '/conversations/{conversationId}/reopen', method: 'POST', fields: [conversation] },
	] },
	{ id: 'message', label: 'Message', operations: [
		item('message', 'Message ID', '/messages/{messageId}', 'messageId'),
		list('messages', '/conversations/{conversationId}/messages', [conversation]),
		{ ...search('messages in a conversation', '/conversations/{conversationId}/messages'),
			fields: [conversation, input('search', 'Search Term', 'query', undefined, true)] },
		{ id: 'send', label: 'Send', action: 'Send a message', path: '/conversations/{conversationId}/messages', method: 'POST', fields: [conversation, input('text', 'Message', 'body', undefined, true)] },
	] },
	{ id: 'contact', label: 'Contact', operations: [
		{ id: 'upsert', label: 'Create or Update', action: 'Create or update a contact', path: '/customers', method: 'POST', fields: contactFields },
		item('contact', 'Contact ID', '/customers/{customerId}', 'customerId'),
		list('contacts', '/customers'),
		search('contacts', '/customers'),
		{ id: 'update', label: 'Update', action: 'Update a contact', path: '/customers/{customerId}', method: 'PATCH', fields: [contact, ...contactFields] },
	] },
	{ id: 'product', label: 'Product', operations: [
		item('product', 'Product ID', '/products/{productId}', 'productId'),
		list('products', '/products'),
		search('products', '/products'),
		{ id: 'inventory', label: 'Get Inventory Availability', action: 'Get inventory availability', path: '/products/{productId}', fields: [product], project: ['id', 'name', 'sku', 'stockStatus', 'stockQuantity', 'updatedAt'] },
	] },
	{ id: 'order', label: 'Order', operations: [
		item('order', 'Order ID', '/orders/{orderId}', 'orderId'),
		list('orders', '/orders'),
		search('orders by order number or external ID', '/orders'),
		{ id: 'history', label: 'Get Customer Order History', action: 'Get customer order history', path: '/orders', paged: true, fields: [input('customerId', 'Contact ID', 'query', undefined, true)] },
		{ id: 'shipment', label: 'Get Shipment Tracking', action: 'Get shipment tracking', path: '/orders/{orderId}', fields: [order], project: ['id', 'orderNumber', 'trackingNumber', 'trackingUrl', 'carrier', 'status', 'updatedAt'] },
	] },
	{ id: 'ai', label: 'AI', operations: [
		{ id: 'classifyMessage', label: 'Classify Message', action: 'Classify a support message', path: '/ai/classify-message', method: 'POST', readOnly: true, fields: [input('text', 'Message', 'body', undefined, true)] },
	] },
	{ id: 'analytics', label: 'Analytics', operations: [
		{ id: 'get', label: 'Get Support Summary', action: 'Get a support summary', path: '/analytics/summary', fields: [input('from', 'From', 'query'), input('to', 'To', 'query')] },
	] },
];

export const catalogResources = resources.filter(({ id }) => id === 'product');

export function resourceProperties(available: Resource[]): INodeProperties[] {
	const properties: INodeProperties[] = [{
		displayName: 'Resource', name: 'resource', type: 'options', noDataExpression: true,
		options: available.map(({ id, label }) => ({ name: label, value: id })).sort((a, b) => a.name.localeCompare(b.name)),
		default: 'product',
	}];
	for (const resource of available) {
		properties.push({
			displayName: 'Operation', name: 'operation', type: 'options', noDataExpression: true,
			displayOptions: { show: { resource: [resource.id] } },
			options: resource.operations.map(({ id, label, action }) => ({ name: label, value: id, action })).sort((a, b) => a.name.localeCompare(b.name)),
			default: 'get',
			...(resource.id === 'ai' ? { default: 'classifyMessage' } : {}),
		});
		for (const operation of resource.operations) {
			const displayOptions = { show: { resource: [resource.id], operation: [operation.id] } };
			for (const parameter of operation.fields ?? []) {
				const choices = parameter.choices?.map((value) => ({
					name: value.toLowerCase().split('_').map((word) => word[0].toUpperCase() + word.slice(1)).join(' '),
					value,
				})).sort((a, b) => a.name.localeCompare(b.name));
				properties.push({
					displayName: parameter.agentList ? 'Assignee Name or ID' : parameter.label,
					name: parameter.name, type: choices || parameter.agentList ? 'options' : 'string',
					default: parameter.required ? choices?.[0]?.value ?? '' : '',
					required: parameter.required,
					displayOptions,
					...(choices ? { options: parameter.required ? choices : [{ name: 'Not Set', value: '' }, ...choices] } : {}),
					...(parameter.agentList ? { typeOptions: { loadOptionsMethod: 'agents' }, description: 'Choose from the list, or specify an ID using an expression' } : {}),
				});
			}
			if (operation.paged) {
				properties.push({ displayName: 'Return All', name: 'returnAll', type: 'boolean', default: false, displayOptions, description: 'Whether to return all results or only up to a given limit' });
				properties.push({
					displayName: 'Limit', name: 'limit', type: 'number', default: 50,
					typeOptions: { minValue: 1, maxValue: 10000 },
					displayOptions: { show: { ...displayOptions.show, returnAll: [false] } },
					description: 'Max number of results to return',
				});
			}
			if (operation.method && !operation.readOnly) properties.push({
				displayName: 'Idempotency Key', name: 'idempotencyKey', type: 'string', default: '', displayOptions,
				description: 'Stable key for this write across separate executions. Leave blank for an execution-scoped key.',
			});
		}
	}
	return properties;
}
