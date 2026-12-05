import { NodeConnectionTypes } from 'n8n-workflow';
import type { IExecuteFunctions, INodeType, INodeTypeDescription } from 'n8n-workflow';
import { executeZoeRelay } from './execute';
import { catalogResources, resourceProperties } from './operations';

export class ZoeRelayCatalog implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'ZoeRelay Catalog',
		name: 'zoeRelayCatalog',
		icon: { light: 'file:zoerelay.svg', dark: 'file:zoerelay.svg' },
		group: ['transform'],
		version: 1,
		description: 'Read ZoeRelay products and inventory from an AI Agent',
		defaults: { name: 'ZoeRelay Catalog' },
		subtitle: '={{$parameter["operation"]}}',
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'zoeRelayApi', required: true }],
		properties: resourceProperties(catalogResources),
	};
	async execute(this: IExecuteFunctions) {
		return await executeZoeRelay(this, catalogResources);
	}
}
