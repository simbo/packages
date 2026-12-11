import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createOctokit } from './create-octokit.js';
import { hasStatus } from './has-status.js';
import { HTTP_STATUS } from './http-status.js';
import { ignoreNotFound } from './ignore-not-found.js';

let server: Server;
let baseUrl: string;
let status: number;

beforeEach(async () => {
  status = 200;
  server = createServer((_request, response) => {
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(status === 200 ? { default_branch: 'main' } : { message: 'Failed' }));
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  await new Promise(resolve => server.close(resolve));
});

describe('ignoreNotFound', () => {
  it('resolves to the result of a successful request', async () => {
    const octokit = createOctokit('test-token', { baseUrl });

    const response = await ignoreNotFound(octokit.rest.repos.get({ owner: 'owner', repo: 'repo' }));

    expect(response?.data.default_branch).toBe('main');
  });

  it('resolves to undefined for a missing resource', async () => {
    status = HTTP_STATUS.NOT_FOUND;
    const octokit = createOctokit('test-token', { baseUrl });

    await expect(ignoreNotFound(octokit.rest.repos.get({ owner: 'owner', repo: 'repo' }))).resolves.toBeUndefined();
  });

  it('rejects with the error of other failures', async () => {
    status = HTTP_STATUS.UNPROCESSABLE_ENTITY;
    const octokit = createOctokit('test-token', { baseUrl });

    const rejection = await ignoreNotFound(octokit.rest.repos.get({ owner: 'owner', repo: 'repo' })).catch(
      (error: unknown) => error,
    );

    expect(hasStatus(rejection, HTTP_STATUS.UNPROCESSABLE_ENTITY)).toBe(true);
  });

  it('rejects with errors that have no status', async () => {
    const failure = new Error('Network down');

    await expect(ignoreNotFound(Promise.reject(failure))).rejects.toBe(failure);
  });
});
