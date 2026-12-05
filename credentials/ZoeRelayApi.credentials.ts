import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, INodeProperties } from 'n8n-workflow';

export class ZoeRelayApi implements ICredentialType {
	name = 'zoeRelayApi';
	displayName = 'ZoeRelay API';
	icon = 'file:zoerelay.svg' as const;
	documentationUrl = 'https://zoerelay.com/api/public/v1/openapi.json';
	properties: INodeProperties[] = [
		{
			displayName: 'Workspace API Token',
			name: 'apiToken',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description: 'Create a scoped API token in the ZoeRelay workspace. Use a separate token for each n8n instance.',
		},
		{
			displayName: 'Environment',
			name: 'environment',
			type: 'options',
			options: [
				{ name: 'ZoeRelay', value: 'production' },
				{ name: 'Local QA', value: 'local' },
			],
			default: 'production',
			description: 'Local QA connects to the isolated ZoeRelay fixture on this machine and requires a disposable token',
		},
	];
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: { headers: { Authorization: '=Bearer {{$credentials.apiToken}}' } },
	};
	test: ICredentialTestRequest = {
		request: {
			baseURL: "={{ $credentials.environment === 'local' ? 'http://127.0.0.1:47818/api/public/v1' : 'https://zoerelay.com/api/public/v1' }}",
			url: '/n8n/connection',
			disableFollowRedirect: true,
		},
	};
}
