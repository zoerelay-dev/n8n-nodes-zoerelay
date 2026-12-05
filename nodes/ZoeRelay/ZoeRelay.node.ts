import { NodeConnectionTypes } from 'n8n-workflow';
import type { IExecuteFunctions, ILoadOptionsFunctions, INodeType, INodeTypeDescription } from 'n8n-workflow';
import { zoeRelayRequest } from './api';
import { executeZoeRelay } from './execute';
import { resourceProperties, resources } from './operations';

export class ZoeRelay implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'ZoeRelay',
		name: 'zoeRelay',
		icon: { light: 'file:zoerelay.svg', dark: 'file:zoerelay.svg' },
		group: ['transform'],
		version: 1,
		description: 'Manage support tickets, messages, contacts, and Shopify commerce data in ZoeRelay',
		defaults: { name: 'ZoeRelay' },
		subtitle: '={{$parameter["operation"]}}',
		usableAsTool: undefined,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'zoeRelayApi', required: true }],
		properties: resourceProperties(resources),
	};
	methods = {
		loadOptions: {
			async agents(this: ILoadOptionsFunctions) {
				const { data } = await zoeRelayRequest<{ data: Array<{ user: { id: string; name: string | null } }> }>(this, '/agents');
				return data.map(({ user }) => ({ name: user.name || user.id, value: user.id }));
			},
		},
	};
	async execute(this: IExecuteFunctions) {
		return await executeZoeRelay(this, resources);
	}
}
