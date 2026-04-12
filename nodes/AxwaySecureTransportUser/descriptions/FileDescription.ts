import { INodeProperties } from 'n8n-workflow';

export const fileOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: { resource: ['file'] },
		},
		options: [
			{
				name: 'List',
				value: 'list',
				description: 'List files and folders in a directory',
				action: 'List files in a directory',
			},
			{
				name: 'Download',
				value: 'download',
				description: 'Download a file',
				action: 'Download a file',
			},
			{
				name: 'Upload',
				value: 'upload',
				description: 'Upload a file',
				action: 'Upload a file',
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a file or directory',
				action: 'Delete a file or directory',
			},
			{
				name: 'Rename',
				value: 'rename',
				description: 'Rename a file or directory',
				action: 'Rename a file or directory',
			},
			{
				name: 'Create Folder',
				value: 'createFolder',
				description: 'Create a new directory',
				action: 'Create a new directory',
			},
			{
				name: 'Get Info',
				value: 'getInfo',
				description: 'Get metadata of a file or directory',
				action: 'Get metadata of a file or directory',
			},
			{
				name: 'Share',
				value: 'share',
				description: 'Share a directory with collaborators',
				action: 'Share a directory',
			},
			{
				name: 'Unshare',
				value: 'unshare',
				description: 'Remove sharing from a directory',
				action: 'Unshare a directory',
			},
		],
		default: 'list',
	},
];

export const fileFields: INodeProperties[] = [
	// ── LIST ──────────────────────────────────────────────────────────────────
	{
		displayName: 'Directory Path',
		name: 'directoryPath',
		type: 'string',
		default: '/',
		placeholder: '/home/user1/inbox',
		description: 'Path of the directory to list. Use "/" for the home directory.',
		required: true,
		displayOptions: {
			show: { resource: ['file'], operation: ['list'] },
		},
	},
	{
		displayName: 'Additional Options',
		name: 'listOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: { resource: ['file'], operation: ['list'] },
		},
		options: [
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				default: 100,
				description: 'Max number of results to return',
				typeOptions: { minValue: 1, maxValue: 1000 },
			},
			{
				displayName: 'Offset',
				name: 'offset',
				type: 'number',
				default: 0,
				description: 'Number of results to skip',
			},
			{
				displayName: 'Sort By',
				name: 'sortBy',
				type: 'options',
				options: [
					{ name: 'File Name', value: 'fileName' },
					{ name: 'Last Modified', value: 'lastModifiedTime' },
					{ name: 'Size', value: 'size' },
				],
				default: 'fileName',
			},
			{
				displayName: 'Order',
				name: 'order',
				type: 'options',
				options: [
					{ name: 'Ascending', value: 'ASC' },
					{ name: 'Descending', value: 'DESC' },
				],
				default: 'ASC',
			},
			{
				displayName: 'Show Hidden Files',
				name: 'showdots',
				type: 'boolean',
				default: false,
				description: 'Whether to include hidden files (starting with .)',
			},
		],
	},

	// ── DOWNLOAD ─────────────────────────────────────────────────────────────
	{
		displayName: 'File Path',
		name: 'filePath',
		type: 'string',
		default: '',
		placeholder: '/inbox/report.pdf',
		description: 'Path of the file to download',
		required: true,
		displayOptions: {
			show: { resource: ['file'], operation: ['download'] },
		},
	},
	{
		displayName: 'Binary Property',
		name: 'binaryPropertyName',
		type: 'string',
		default: 'data',
		description: 'Name of the binary property to store the downloaded file',
		displayOptions: {
			show: { resource: ['file'], operation: ['download'] },
		},
	},

	// ── UPLOAD ────────────────────────────────────────────────────────────────
	{
		displayName: 'Destination Path',
		name: 'destinationPath',
		type: 'string',
		default: '',
		placeholder: '/inbox/report.pdf',
		description: 'Full destination path including filename (e.g. /inbox/myfile.txt)',
		required: true,
		displayOptions: {
			show: { resource: ['file'], operation: ['upload'] },
		},
	},
	{
		displayName: 'Binary Property',
		name: 'binaryPropertyName',
		type: 'string',
		default: 'data',
		description: 'Name of the binary property containing the file to upload',
		displayOptions: {
			show: { resource: ['file'], operation: ['upload'] },
		},
	},
	{
		displayName: 'Transfer Mode',
		name: 'transferMode',
		type: 'options',
		options: [
			{ name: 'Binary', value: 'BINARY' },
			{ name: 'ASCII', value: 'ASCII' },
		],
		default: 'BINARY',
		description: 'File transfer mode',
		displayOptions: {
			show: { resource: ['file'], operation: ['upload'] },
		},
	},

	// ── DELETE ────────────────────────────────────────────────────────────────
	{
		displayName: 'File Path',
		name: 'filePath',
		type: 'string',
		default: '',
		placeholder: '/inbox/old-report.pdf',
		description: 'Path of the file or directory to delete',
		required: true,
		displayOptions: {
			show: { resource: ['file'], operation: ['delete'] },
		},
	},

	// ── RENAME ───────────────────────────────────────────────────────────────
	{
		displayName: 'File Path',
		name: 'filePath',
		type: 'string',
		default: '',
		placeholder: '/inbox/old-name.txt',
		description: 'Current path of the file or directory',
		required: true,
		displayOptions: {
			show: { resource: ['file'], operation: ['rename'] },
		},
	},
	{
		displayName: 'New Name',
		name: 'newName',
		type: 'string',
		default: '',
		placeholder: 'new-name.txt',
		description: 'New name for the file or directory (just the name, not the full path)',
		required: true,
		displayOptions: {
			show: { resource: ['file'], operation: ['rename'] },
		},
	},

	// ── CREATE FOLDER ────────────────────────────────────────────────────────
	{
		displayName: 'Folder Path',
		name: 'folderPath',
		type: 'string',
		default: '',
		placeholder: '/inbox/new-folder',
		description: 'Full path of the new directory to create',
		required: true,
		displayOptions: {
			show: { resource: ['file'], operation: ['createFolder'] },
		},
	},

	// ── GET INFO ─────────────────────────────────────────────────────────────
	{
		displayName: 'File Path',
		name: 'filePath',
		type: 'string',
		default: '',
		placeholder: '/inbox/report.pdf',
		description: 'Path of the file or directory to get info for',
		required: true,
		displayOptions: {
			show: { resource: ['file'], operation: ['getInfo'] },
		},
	},

	// ── SHARE ────────────────────────────────────────────────────────────────
	{
		displayName: 'Directory Path',
		name: 'filePath',
		type: 'string',
		default: '',
		placeholder: '/shared-folder',
		description: 'Path of the directory to share',
		required: true,
		displayOptions: {
			show: { resource: ['file'], operation: ['share'] },
		},
	},
	{
		displayName: 'Collaborators',
		name: 'collaborators',
		type: 'string',
		default: '',
		placeholder: 'user1@email.com, user2@email.com',
		description: 'Comma-separated list of email addresses to share with',
		required: true,
		displayOptions: {
			show: { resource: ['file'], operation: ['share'] },
		},
	},
	{
		displayName: 'Share Rights',
		name: 'shareRights',
		type: 'options',
		options: [
			{ name: 'Read Only', value: 'READONLY' },
			{ name: 'Read Write', value: 'READWRITE' },
		],
		default: 'READONLY',
		displayOptions: {
			show: { resource: ['file'], operation: ['share'] },
		},
	},
	{
		displayName: 'Enable Notifications',
		name: 'enableNotifications',
		type: 'boolean',
		default: true,
		description: 'Whether to notify collaborators by email',
		displayOptions: {
			show: { resource: ['file'], operation: ['share'] },
		},
	},

	// ── UNSHARE ──────────────────────────────────────────────────────────────
	{
		displayName: 'Directory Path',
		name: 'filePath',
		type: 'string',
		default: '',
		placeholder: '/shared-folder',
		description: 'Path of the directory to unshare',
		required: true,
		displayOptions: {
			show: { resource: ['file'], operation: ['unshare'] },
		},
	},
];
