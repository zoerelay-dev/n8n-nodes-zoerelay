import { NodeApiError, NodeOperationError } from 'n8n-workflow';
import type { IDataObject, IExecuteFunctions, INodeExecutionData, IHttpRequestOptions } from 'n8n-workflow';
import { zoeRelayRequest } from './api';
import type { Resource } from './operations';

type Response = { data: IDataObject | IDataObject[]; meta?: { hasMore?: boolean; nextCursor?: string } };

export async function executeZoeRelay(context: IExecuteFunctions, available: Resource[]): Promise<INodeExecutionData[][]> {
	const items = context.getInputData();
	const output: INodeExecutionData[] = [];
	for (let index = 0; index < items.length; index++) {
		try {
			const resource = available.find(({ id }) => id === context.getNodeParameter('resource', index));
			const operation = resource?.operations.find(({ id }) => id === context.getNodeParameter('operation', index));
			if (!operation) throw new NodeOperationError(context.getNode(), 'Choose a supported resource and operation.', { itemIndex: index });
			let path = operation.path;
			const body: IDataObject = { ...operation.body };
			const qs: IDataObject = {};
			for (const parameter of operation.fields ?? []) {
				const value = String(context.getNodeParameter(parameter.name, index, '') ?? '').trim();
				if (!value) {
					if (parameter.required) throw new NodeOperationError(context.getNode(), `${parameter.label} is required.`, { itemIndex: index });
					continue;
				}
				if (parameter.choices && !parameter.choices.includes(value)) {
					throw new NodeOperationError(context.getNode(), `Select a valid ${parameter.label.toLowerCase()}.`, { itemIndex: index });
				}
				if (parameter.target === 'body') body[parameter.name] = value;
				else if (parameter.target === 'query') qs[parameter.name] = value;
				else {
					if (!/^[\w:-]{1,160}$/.test(value)) throw new NodeOperationError(context.getNode(), `${parameter.label} is invalid.`, { itemIndex: index });
					path = path.replace(`{${parameter.name}}`, encodeURIComponent(value));
				}
			}
			const options: Omit<IHttpRequestOptions, 'url'> = { qs };
			if (operation.method) {
				options.method = operation.method;
				options.body = body;
			}
			if (operation.method && !operation.readOnly) {
				const key = String(context.getNodeParameter('idempotencyKey', index, '')).trim() ||
					`n8n:${context.getWorkflow().id ?? 'manual'}:${context.getExecutionId()}:${context.getNode().id}:${index}`;
				if (!/^[\x21-\x7e]{8,160}$/.test(key)) throw new NodeOperationError(context.getNode(), 'Use 8 to 160 printable ASCII characters without spaces for the idempotency key.', { itemIndex: index });
				options.headers = { 'Idempotency-Key': key };
			}
			const returnAll = operation.paged && context.getNodeParameter('returnAll', index, false);
			const limit = operation.paged && !returnAll ? Number(context.getNodeParameter('limit', index, 50)) : Infinity;
			if (limit !== Infinity && (!Number.isInteger(limit) || limit < 1 || limit > 10000)) {
				throw new NodeOperationError(context.getNode(), 'Limit must be an integer from 1 to 10,000.', { itemIndex: index });
			}
			const results: IDataObject[] = [];
			const seen = new Set<string>();
			for (;;) {
				if (operation.paged) qs.limit = Math.min(100, limit - results.length);
				const response = await zoeRelayRequest<Response>(context, path, options);
				const data = Array.isArray(response.data) ? response.data : [response.data];
				results.push(...data.slice(0, limit - results.length));
				if (!operation.paged || !response.meta?.hasMore || results.length >= limit) break;
				const cursor = response.meta.nextCursor;
				if (!cursor || seen.has(cursor) || seen.size >= 1000) {
					throw new NodeOperationError(context.getNode(), 'ZoeRelay pagination could not safely continue. Apply a filter or use a smaller limit.', { itemIndex: index });
				}
				seen.add(cursor);
				qs.cursor = cursor;
			}
			for (const record of results) {
				const json = operation.project
					? Object.fromEntries(operation.project.filter((key) => key in record).map((key) => [key, record[key]]))
					: record;
				output.push({ json, pairedItem: { item: index } });
			}
		} catch (error) {
			const message = error instanceof Error ? error.message : 'ZoeRelay request failed.';
			if (!context.continueOnFail()) {
				throw new NodeApiError(context.getNode(), { message }, { itemIndex: index });
			}
			output.push({ json: { error: message }, pairedItem: { item: index } });
		}
	}
	return [output];
}
