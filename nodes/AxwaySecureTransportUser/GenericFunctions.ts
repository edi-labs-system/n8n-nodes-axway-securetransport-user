import type {
	IExecuteFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	IDataObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

/**
 * Resolves the base URL for the SecureTransport End-User API.
 */
export function getBaseUrl(credentials: IDataObject): string {
	const host = credentials.host as string;
	const port = credentials.port as number;
	return `https://${host}:${port}/api/v2.0`;
}

/**
 * Login to ST and capture the CSRF token from response headers.
 * Returns { cookies, csrfToken }.
 */
export async function stLogin(
	this: IExecuteFunctions,
	credentials: IDataObject,
): Promise<{ cookies: string; csrfToken: string }> {
	const baseUrl = getBaseUrl(credentials);
	const ignoreSsl = credentials.ignoreSslIssues as boolean;

	const host = credentials.host as string;
	const port = credentials.port as number;

	const options: IHttpRequestOptions = {
		method: 'POST' as IHttpRequestMethods,
		url: `${baseUrl}/myself`,
		headers: {
			Accept: 'application/json',
			'Content-Type': 'application/json',
			Referer: `https://${host}:${port}`,
		},
		auth: {
			username: credentials.username as string,
			password: credentials.password as string,
		},
		skipSslCertificateValidation: ignoreSsl,
		returnFullResponse: true,
		ignoreHttpStatusErrors: true,
	};

	const response = await this.helpers.httpRequest(options);
	const resp = response as IDataObject;

	if (resp.statusCode && (resp.statusCode as number) !== 200) {
		const body = resp.body as IDataObject | undefined;
		const apiMessage = body?.message || resp.body || '';
		const hint = (resp.statusCode as number) === 401
			? ' — Check username/password, or verify the End-User REST API is enabled on the SecureTransport server.'
			: '';
		throw new NodeApiError(this.getNode(), {
			message: `Login failed: HTTP ${resp.statusCode} — ${apiMessage}${hint}`,
		});
	}

	// Extract CSRF token from response headers
	const headers = (resp.headers || {}) as IDataObject;
	const csrfToken = (headers.csrftoken || headers.csrfToken || '') as string;

	// Extract Set-Cookie for session maintenance
	const setCookie = headers['set-cookie'];
	let cookies = '';
	if (Array.isArray(setCookie)) {
		cookies = (setCookie as string[]).map((c) => c.split(';')[0]).join('; ');
	} else if (typeof setCookie === 'string') {
		cookies = setCookie.split(';')[0];
	}

	return { cookies, csrfToken };
}

/**
 * Logout from ST — best effort, ignore errors.
 */
export async function stLogout(
	this: IExecuteFunctions,
	credentials: IDataObject,
	cookies: string,
	csrfToken: string,
): Promise<void> {
	const baseUrl = getBaseUrl(credentials);
	const ignoreSsl = credentials.ignoreSslIssues as boolean;

	const host = credentials.host as string;
	const port = credentials.port as number;

	try {
		await this.helpers.httpRequest({
			method: 'DELETE' as IHttpRequestMethods,
			url: `${baseUrl}/myself`,
			headers: { Cookie: cookies, csrfToken, Referer: `https://${host}:${port}` },
			skipSslCertificateValidation: ignoreSsl,
			ignoreHttpStatusErrors: true,
		});
	} catch {
		// Ignore logout errors
	}
}

/**
 * Makes an authenticated API request to SecureTransport.
 * Returns the parsed body on success, or throws NodeApiError with the
 * API response body on 4xx/5xx.
 */
export async function stApiRequest(
	this: IExecuteFunctions,
	method: IHttpRequestMethods,
	path: string,
	cookies: string,
	csrfToken: string,
	credentials: IDataObject,
	body?: IDataObject,
	qs?: IDataObject,
	extraHeaders?: IDataObject,
): Promise<IDataObject> {
	const baseUrl = getBaseUrl(credentials);
	const ignoreSsl = credentials.ignoreSslIssues as boolean;

	const host = credentials.host as string;
	const port = credentials.port as number;

	const headers: IDataObject = {
		Accept: 'application/json',
		'Content-Type': 'application/json',
		Referer: `https://${host}:${port}`,
		Cookie: cookies,
		csrfToken,
		...(extraHeaders || {}),
	};

	const options: IHttpRequestOptions = {
		method,
		url: `${baseUrl}${path}`,
		headers,
		skipSslCertificateValidation: ignoreSsl,
		returnFullResponse: true,
		ignoreHttpStatusErrors: true,
	};

	if (body && Object.keys(body).length > 0) {
		options.body = body;
	}
	if (qs && Object.keys(qs).length > 0) {
		options.qs = qs;
	}

	const response = await this.helpers.httpRequest(options);
	const resp = response as IDataObject;
	const status = resp.statusCode as number;

	if (status >= 400) {
		// Extract API error message from response body
		const respBody = resp.body as IDataObject | string | undefined;
		let apiMessage = '';
		if (typeof respBody === 'string') {
			apiMessage = respBody;
		} else if (respBody && typeof respBody === 'object') {
			apiMessage = (respBody.message as string) || JSON.stringify(respBody);
		}
		throw new NodeApiError(this.getNode(), {
			message: `${method} ${path} failed: HTTP ${status} — ${apiMessage || 'no body'}`,
		});
	}

	return (resp.body as IDataObject) || {};
}

/**
 * Makes an authenticated API request that returns binary data (file download).
 */
export async function stApiRequestBinary(
	this: IExecuteFunctions,
	path: string,
	cookies: string,
	csrfToken: string,
	credentials: IDataObject,
	qs?: IDataObject,
): Promise<Buffer> {
	const baseUrl = getBaseUrl(credentials);
	const ignoreSsl = credentials.ignoreSslIssues as boolean;
	const host = credentials.host as string;
	const port = credentials.port as number;

	const options: IHttpRequestOptions = {
		method: 'GET' as IHttpRequestMethods,
		url: `${baseUrl}${path}`,
		headers: { Cookie: cookies, csrfToken, Referer: `https://${host}:${port}` },
		skipSslCertificateValidation: ignoreSsl,
		encoding: 'arraybuffer',
		returnFullResponse: true,
		ignoreHttpStatusErrors: true,
	};

	if (qs && Object.keys(qs).length > 0) {
		options.qs = qs;
	}

	const response = await this.helpers.httpRequest(options);
	const resp = response as IDataObject;

	if (resp.statusCode && (resp.statusCode as number) >= 400) {
		throw new NodeApiError(this.getNode(), {
			message: `Download failed: HTTP ${resp.statusCode}`,
		});
	}

	return resp.body as Buffer;
}

/**
 * Uploads binary data to ST via PUT (chunked upload to fileOperations).
 */
export async function stApiRequestUpload(
	this: IExecuteFunctions,
	path: string,
	cookies: string,
	csrfToken: string,
	credentials: IDataObject,
	binaryData: Buffer,
	contentType: string,
): Promise<IDataObject> {
	const baseUrl = getBaseUrl(credentials);
	const ignoreSsl = credentials.ignoreSslIssues as boolean;
	const host = credentials.host as string;
	const port = credentials.port as number;

	const options: IHttpRequestOptions = {
		method: 'PUT' as IHttpRequestMethods,
		url: `${baseUrl}${path}`,
		headers: {
			'Content-Type': contentType,
			Referer: `https://${host}:${port}`,
			Cookie: cookies,
			csrfToken,
		},
		body: binaryData,
		skipSslCertificateValidation: ignoreSsl,
		returnFullResponse: true,
		ignoreHttpStatusErrors: true,
	};

	const response = await this.helpers.httpRequest(options);
	const resp = response as IDataObject;

	if (resp.statusCode && (resp.statusCode as number) >= 400) {
		throw new NodeApiError(this.getNode(), {
			message: `Upload failed: HTTP ${resp.statusCode}`,
		});
	}

	return resp;
}
