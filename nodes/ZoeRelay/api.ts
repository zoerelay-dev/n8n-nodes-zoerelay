import type { IExecuteFunctions, IHookFunctions, IHttpRequestOptions, ILoadOptionsFunctions, IWebhookFunctions } from 'n8n-workflow';

type HttpContext = IExecuteFunctions | IHookFunctions | ILoadOptionsFunctions | IWebhookFunctions;

export async function zoeRelayRequest<T>(
	context: HttpContext,
	path: string,
	options: Omit<IHttpRequestOptions, 'url'> = {},
): Promise<T> {
	const credential = await context.getCredentials('zoeRelayApi');
	const base = credential.environment === 'local'
		? 'http://127.0.0.1:47818/api/public/v1'
		: 'https://zoerelay.com/api/public/v1';

	return await context.helpers.httpRequestWithAuthentication.call(context, 'zoeRelayApi', {
		...options,
		url: base + path,
		json: true,
		disableFollowRedirect: true,
		timeout: 15_000,
	}) as T;
}
