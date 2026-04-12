import { INodeProperties } from 'n8n-workflow';

export const transferOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: { resource: ['transfer'] },
		},
		options: [
			{
				name: 'List',
				value: 'list',
				description: 'List transfer log entries',
				action: 'List transfer log entries',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get details of a specific transfer',
				action: 'Get transfer details',
			},
			{
				name: 'Push',
				value: 'push',
				description: 'Initiate a push (send) transfer to a remote site',
				action: 'Push file to remote site',
			},
			{
				name: 'Pull',
				value: 'pull',
				description: 'Initiate a pull (receive) transfer from a remote site',
				action: 'Pull file from remote site',
			},
		],
		default: 'list',
	},
];

export const transferFields: INodeProperties[] = [
	// ── LIST ──────────────────────────────────────────────────────────────────
	{
		displayName: 'Filters',
		name: 'transferFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: {
			show: { resource: ['transfer'], operation: ['list'] },
		},
		options: [
			{
				displayName: 'File Name',
				name: 'file',
				type: 'string',
				default: '',
				description: 'Filter by file name (supports wildcards)',
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'All', value: '' },
					{ name: 'Completed', value: 'COMPLETED' },
					{ name: 'Failed', value: 'FAILED' },
					{ name: 'In Progress', value: 'IN_PROGRESS' },
				],
				default: '',
			},
			{
				displayName: 'Protocol',
				name: 'protocol',
				type: 'options',
				options: [
					{ name: 'All', value: '' },
					{ name: 'SSH/SFTP', value: 'ssh' },
					{ name: 'FTP', value: 'ftp' },
					{ name: 'HTTP', value: 'http' },
					{ name: 'AS2', value: 'as2' },
					{ name: 'PeSIT', value: 'pesit' },
				],
				default: '',
			},
			{
				displayName: 'Direction',
				name: 'direction',
				type: 'options',
				options: [
					{ name: 'All', value: '' },
					{ name: 'Inbound', value: 'INBOUND' },
					{ name: 'Outbound', value: 'OUTBOUND' },
				],
				default: '',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				default: 50,
				typeOptions: { minValue: 1, maxValue: 1000 },
			},
			{
				displayName: 'Offset',
				name: 'offset',
				type: 'number',
				default: 0,
			},
		],
	},

	// ── GET ───────────────────────────────────────────────────────────────────
	{
		displayName: 'Transfer ID',
		name: 'transferId',
		type: 'string',
		default: '',
		description: 'ID of the transfer to retrieve',
		required: true,
		displayOptions: {
			show: { resource: ['transfer'], operation: ['get'] },
		},
	},

	// ── PUSH ─────────────────────────────────────────────────────────────────
	{
		displayName: 'File Path',
		name: 'filePath',
		type: 'string',
		default: '',
		placeholder: '/outbox/report.pdf',
		description: 'Path of the file to push',
		required: true,
		displayOptions: {
			show: { resource: ['transfer'], operation: ['push'] },
		},
	},
	{
		displayName: 'Site Name',
		name: 'siteName',
		type: 'string',
		default: '',
		placeholder: 'MySFTPSite',
		description: 'Name of the transfer site to push to',
		required: true,
		displayOptions: {
			show: { resource: ['transfer'], operation: ['push'] },
		},
	},
	{
		displayName: 'Push Options',
		name: 'pushOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: { resource: ['transfer'], operation: ['push'] },
		},
		options: [
			{
				displayName: 'Transfer Profile',
				name: 'transferProfile',
				type: 'string',
				default: '',
				description: 'Name of the transfer profile to use',
			},
			{
				displayName: 'Asynchronous',
				name: 'asynchronousCall',
				type: 'boolean',
				default: true,
				description: 'Whether to execute the transfer asynchronously',
			},
		],
	},

	// ── PULL ─────────────────────────────────────────────────────────────────
	{
		displayName: 'Site Name',
		name: 'siteName',
		type: 'string',
		default: '',
		placeholder: 'MySFTPSite',
		description: 'Name of the transfer site to pull from',
		required: true,
		displayOptions: {
			show: { resource: ['transfer'], operation: ['pull'] },
		},
	},
	{
		displayName: 'Destination Directory',
		name: 'destinationDirectory',
		type: 'string',
		default: '/',
		placeholder: '/inbox',
		description: 'Directory to store the pulled files',
		displayOptions: {
			show: { resource: ['transfer'], operation: ['pull'] },
		},
	},
	{
		displayName: 'Pull Options',
		name: 'pullOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: { resource: ['transfer'], operation: ['pull'] },
		},
		options: [
			{
				displayName: 'Transfer Profile',
				name: 'transferProfile',
				type: 'string',
				default: '',
				description: 'Name of the transfer profile to use',
			},
			{
				displayName: 'Max Parallel Pulls',
				name: 'maxParallelSitPulls',
				type: 'number',
				default: 1,
				description: 'Maximum number of parallel site pulls',
			},
		],
	},
];
