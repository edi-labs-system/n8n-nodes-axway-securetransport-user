import { INodeProperties } from 'n8n-workflow';

export const accountOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: { resource: ['account'] },
		},
		options: [
			{
				name: 'Get Profile',
				value: 'getProfile',
				description: 'Get the logged-in user account info',
				action: 'Get user profile',
			},
			{
				name: 'Change Password',
				value: 'changePassword',
				description: 'Change the user password',
				action: 'Change user password',
			},
			{
				name: 'Get Address Book',
				value: 'getAddressBook',
				description: 'List address book entries',
				action: 'List address book entries',
			},
		],
		default: 'getProfile',
	},
];

export const accountFields: INodeProperties[] = [
	// ── CHANGE PASSWORD ──────────────────────────────────────────────────────
	{
		displayName: 'Old Password',
		name: 'oldPassword',
		type: 'string',
		typeOptions: { password: true },
		default: '',
		required: true,
		displayOptions: {
			show: { resource: ['account'], operation: ['changePassword'] },
		},
	},
	{
		displayName: 'New Password',
		name: 'newPassword',
		type: 'string',
		typeOptions: { password: true },
		default: '',
		required: true,
		displayOptions: {
			show: { resource: ['account'], operation: ['changePassword'] },
		},
	},
];
