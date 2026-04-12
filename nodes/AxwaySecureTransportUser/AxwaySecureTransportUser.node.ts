import type {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IDataObject,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import {
	stLogin,
	stLogout,
	stApiRequest,
	stApiRequestBinary,
	stApiRequestUpload,
} from './GenericFunctions';

import { fileOperations, fileFields } from './descriptions/FileDescription';
import { transferOperations, transferFields } from './descriptions/TransferDescription';
import { accountOperations, accountFields } from './descriptions/AccountDescription';

export class AxwaySecureTransportUser implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Axway SecureTransport User',
		name: 'axwaySecureTransportUser',
		icon: { light: 'file:../../icons/axway.svg', dark: 'file:../../icons/axway.svg' },
		group: ['input'],
		version: 1,
		subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
		description: 'Interact with Axway SecureTransport End-User API v2.0 — file operations, transfers, and account management.',
		defaults: {
			name: 'SecureTransport User',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: 'axwaySecureTransportUserApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'File',
						value: 'file',
						description: 'File and folder operations (list, upload, download, delete, rename, share)',
					},
					{
						name: 'Transfer',
						value: 'transfer',
						description: 'Transfer operations (list, get, push, pull)',
					},
					{
						name: 'Account',
						value: 'account',
						description: 'User account operations (profile, password, address book)',
					},
				],
				default: 'file',
			},
			...fileOperations,
			...fileFields,
			...transferOperations,
			...transferFields,
			...accountOperations,
			...accountFields,
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const resource = this.getNodeParameter('resource', 0) as string;
		const operation = this.getNodeParameter('operation', 0) as string;
		const credentials = await this.getCredentials('axwaySecureTransportUserApi');

		const { cookies, csrfToken } = await stLogin.call(this, credentials);

		try {
			for (let i = 0; i < items.length; i++) {
				try {
					let responseData: IDataObject = {};

					// ── FILE ─────────────────────────────────────────────
					if (resource === 'file') {

						if (operation === 'list') {
							const dirPath = this.getNodeParameter('directoryPath', i) as string;
							const opts = this.getNodeParameter('listOptions', i, {}) as IDataObject;
							const qs: IDataObject = {};
							if (opts.limit) qs.limit = opts.limit;
							if (opts.offset) qs.offset = opts.offset;
							if (opts.sortBy) qs.sortBy = opts.sortBy;
							if (opts.order) qs.order = opts.order;
							if (opts.showdots) qs.showdots = 'true';
							// When listing home dir use /files (no path param).
							// When listing a subfolder, URL-encode the path but keep slashes.
							const normalized = dirPath === '' || dirPath === '/' ? '' : dirPath.startsWith('/') ? dirPath : '/' + dirPath;
							const path = normalized === '' ? '/files' : `/files${normalized.split('/').map(encodeURIComponent).join('/')}`;
							responseData = await stApiRequest.call(this, 'GET', path, cookies, csrfToken, credentials, undefined, qs);

						} else if (operation === 'download') {
							const filePath = this.getNodeParameter('filePath', i) as string;
							const binaryProp = this.getNodeParameter('binaryPropertyName', i) as string;
							const buffer = await stApiRequestBinary.call(this, `/files${filePath}`, cookies, csrfToken, credentials, { metadata: 'false' });
							const fileName = filePath.split('/').pop() || 'download';
							const binaryData = await this.helpers.prepareBinaryData(buffer, fileName);
							returnData.push({
								json: { fileName, filePath, size: buffer.length },
								binary: { [binaryProp]: binaryData },
								pairedItem: i,
							});
							continue;

						} else if (operation === 'upload') {
							const destPath = this.getNodeParameter('destinationPath', i) as string;
							const binaryProp = this.getNodeParameter('binaryPropertyName', i) as string;
							const transferMode = this.getNodeParameter('transferMode', i) as string;
							const binaryMeta = this.helpers.assertBinaryData(i, binaryProp);
							const buffer = await this.helpers.getBinaryDataBuffer(i, binaryProp);

							const submitResult = await stApiRequest.call(this, 'POST', '/fileOperations', cookies, csrfToken, credentials, {
								operation: 'Upload',
								filePath: `/files${destPath}`,
								customAttributes: { transferMode },
							});
							const opId = submitResult.id as string;
							const ct = binaryMeta.mimeType || 'application/octet-stream';
							await stApiRequestUpload.call(this, `/fileOperations/${opId}`, cookies, csrfToken, credentials, buffer, ct);
							responseData = { success: true, operationId: opId, filePath: destPath, size: buffer.length, transferMode };

						} else if (operation === 'delete') {
							const filePath = this.getNodeParameter('filePath', i) as string;
							await stApiRequest.call(this, 'DELETE', `/files${filePath}`, cookies, csrfToken, credentials);
							responseData = { success: true, deleted: filePath };

						} else if (operation === 'rename') {
							const filePath = this.getNodeParameter('filePath', i) as string;
							const newName = this.getNodeParameter('newName', i) as string;
							// ST does not support PATCH (415). Use PUT with newFilePath instead.
							const parentDir = filePath.substring(0, filePath.lastIndexOf('/'));
							const newFilePath = parentDir ? `${parentDir}/${newName}` : `/${newName}`;
							await stApiRequest.call(this, 'PUT', `/files${filePath}`, cookies, csrfToken, credentials,
								{ newFilePath } as IDataObject,
							);
							responseData = { success: true, oldPath: filePath, newName, newFilePath };

						} else if (operation === 'createFolder') {
							const folderPath = this.getNodeParameter('folderPath', i) as string;
							const folderName = folderPath.split('/').pop() || folderPath;
							// ST requires isDirectory: true in the body to create a directory
							responseData = await stApiRequest.call(
								this, 'POST', `/files${folderPath}`, cookies, csrfToken, credentials,
								{ fileName: folderName, isDirectory: true } as IDataObject,
							);
							responseData = { success: true, created: folderPath };

						} else if (operation === 'getInfo') {
							const filePath = this.getNodeParameter('filePath', i) as string;
							const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
							responseData = await stApiRequest.call(this, 'GET', `/files${encodedPath}`, cookies, csrfToken, credentials, undefined, { metadata: 'true' });

						} else if (operation === 'share') {
							const filePath = this.getNodeParameter('filePath', i) as string;
							const collaborators = (this.getNodeParameter('collaborators', i) as string).split(',').map(c => c.trim()).filter(c => c);
							const shareRights = this.getNodeParameter('shareRights', i) as string;
							const enableNotifications = this.getNodeParameter('enableNotifications', i) as boolean;
							// PATCH /files/{path} with Content-Type: application/json (NOT json-patch+json)
							// path is /sharedDirectoryProperties, shareRights is numeric (1=READONLY)
							const shareValue: IDataObject = {
								isOwner: true,
								collaborators,
								shareRights: shareRights === 'READWRITE' ? 2 : 1,
								enableNotifications,
								enableOwnerNotifications: false,
								showCollaboratorsToAll: false,
							};
							await stApiRequest.call(this, 'PATCH', `/files${filePath}`, cookies, csrfToken, credentials,
								[{ op: 'add', path: '/sharedDirectoryProperties', value: shareValue }] as unknown as IDataObject,
							);
							responseData = { success: true, shared: filePath, collaborators };

						} else if (operation === 'unshare') {
							const filePath = this.getNodeParameter('filePath', i) as string;
							// PATCH with remove /sharedDirectoryProperties
							await stApiRequest.call(this, 'PATCH', `/files${filePath}`, cookies, csrfToken, credentials,
								[{ op: 'remove', path: '/sharedDirectoryProperties' }] as unknown as IDataObject,
							);
							responseData = { success: true, unshared: filePath };
						}

					// ── TRANSFER ─────────────────────────────────────────
					} else if (resource === 'transfer') {

						if (operation === 'list') {
							const filters = this.getNodeParameter('transferFilters', i, {}) as IDataObject;
							const qs: IDataObject = {};
							if (filters.file) qs.file = filters.file;
							if (filters.status) qs.status = filters.status;
							if (filters.protocol) qs.protocol = filters.protocol;
							if (filters.direction) qs.direction = filters.direction;
							if (filters.limit) qs.limit = filters.limit;
							if (filters.offset) qs.offset = filters.offset;
							responseData = await stApiRequest.call(this, 'GET', '/transfers', cookies, csrfToken, credentials, undefined, qs);

						} else if (operation === 'get') {
							const transferId = this.getNodeParameter('transferId', i) as string;
							responseData = await stApiRequest.call(this, 'GET', `/transfers/${transferId}`, cookies, csrfToken, credentials);

						} else if (operation === 'push') {
							const filePath = this.getNodeParameter('filePath', i) as string;
							const siteName = this.getNodeParameter('siteName', i) as string;
							const opts = this.getNodeParameter('pushOptions', i, {}) as IDataObject;
							const pushData: IDataObject = { file: filePath, site: siteName };
							if (opts.transferProfile) pushData.transferProfile = opts.transferProfile;
							if (opts.asynchronousCall !== undefined) pushData.asynchronousCall = opts.asynchronousCall;
							responseData = await stApiRequest.call(this, 'POST', '/transfers/operations', cookies, csrfToken, credentials, { operation: 'push', data: pushData });

						} else if (operation === 'pull') {
							const siteName = this.getNodeParameter('siteName', i) as string;
							const destDir = this.getNodeParameter('destinationDirectory', i) as string;
							const opts = this.getNodeParameter('pullOptions', i, {}) as IDataObject;
							const pullData: IDataObject = { site: siteName, destinationDirectory: destDir };
							if (opts.transferProfile) pullData.transferProfile = opts.transferProfile;
							if (opts.maxParallelSitPulls) pullData.maxParallelSitPulls = opts.maxParallelSitPulls;
							responseData = await stApiRequest.call(this, 'POST', '/transfers/operations', cookies, csrfToken, credentials, { operation: 'pull', data: pullData });
						}

					// ── ACCOUNT ───────────────────────────────────────────
					} else if (resource === 'account') {

						if (operation === 'getProfile') {
							responseData = await stApiRequest.call(this, 'GET', '/myself', cookies, csrfToken, credentials);

						} else if (operation === 'changePassword') {
							const oldPassword = this.getNodeParameter('oldPassword', i) as string;
							const newPassword = this.getNodeParameter('newPassword', i) as string;
							responseData = await stApiRequest.call(this, 'POST', '/myself/password', cookies, csrfToken, credentials, { operation: 'change', oldPassword, newPassword } as IDataObject, { operation: 'change' } as IDataObject);

						} else if (operation === 'getAddressBook') {
							responseData = await stApiRequest.call(this, 'GET', '/myself/addressBook', cookies, csrfToken, credentials);
						}
					}

					returnData.push({ json: responseData, pairedItem: i });

				} catch (error) {
					if (this.continueOnFail()) {
						returnData.push({ json: { error: (error as Error).message }, pairedItem: i });
						continue;
					}
					throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
				}
			}
		} finally {
			await stLogout.call(this, credentials, cookies, csrfToken);
		}

		return [returnData];
	}
}
