import type {
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class AxwaySecureTransportUserApi implements ICredentialType {
	name = 'axwaySecureTransportUserApi';
	displayName = 'Axway SecureTransport User API';
	documentationUrl = 'https://docs.axway.com/bundle/securetransport-57-on-prem-admin-guide/page/end-user-api.html';
	icon: Icon = { light: 'file:../icons/axway.svg', dark: 'file:../icons/axway.dark.svg' };

	properties: INodeProperties[] = [
		{
			displayName: 'Host',
			name: 'host',
			type: 'string',
			default: '',
			placeholder: 'easytest.edi-labs.com',
			description: 'Hostname or IP of the SecureTransport server',
			required: true,
		},
		{
			displayName: 'Port',
			name: 'port',
			type: 'number',
			default: 443,
			description: 'HTTPS port for the End-User API (default 443)',
			required: true,
		},
		{
			displayName: 'Username',
			name: 'username',
			type: 'string',
			default: '',
			required: true,
		},
		{
			displayName: 'Password',
			name: 'password',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
		},
		{
			displayName: 'Ignore SSL Issues',
			name: 'ignoreSslIssues',
			type: 'boolean',
			default: true,
			description: 'Whether to accept self-signed or invalid SSL certificates',
		},
	];

	test: ICredentialTestRequest = {
		request: {
			method: 'POST',
			url: '={{`https://${$credentials.host}:${$credentials.port}/api/v2.0/myself`}}',
			skipSslCertificateValidation: '={{$credentials.ignoreSslIssues}}' as unknown as boolean,
		},
	};
}
