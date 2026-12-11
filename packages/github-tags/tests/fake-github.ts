import { createHash } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

/**
 * A Git object that a reference or a tag object points to.
 */
interface GitObject {
  type: string;
  sha: string;
}

/**
 * An annotated tag object.
 */
interface TagObject {
  object: GitObject;
  message: string;
}

/**
 * A request that the fake GitHub received.
 */
interface ReceivedRequest {
  method: string;
  path: string;
  body: Record<string, unknown> | undefined;
}

/**
 * A reply of the fake GitHub.
 */
interface Reply {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

/**
 * The reply to an unknown resource.
 */
const NOT_FOUND: Reply = { status: 404, body: { message: 'Not Found' } };

/**
 * A handler that replaces the reply to one request; returning `undefined`
 * lets the fake reply as usual.
 */
type Intercept = (request: ReceivedRequest) => Reply | undefined;

/**
 * A fake of the Git database endpoints of the GitHub REST API for one
 * repository `owner/repo`, served on a local port.
 */
export class FakeGitHub {
  public readonly refs = new Map<string, GitObject>();
  public readonly tags = new Map<string, TagObject>();
  public readonly received: ReceivedRequest[] = [];
  public intercept: Intercept | undefined;
  public pageSize = 100;

  readonly #server: Server;

  public constructor() {
    this.#server = createServer((request, response) => {
      void this.#handle(request, response);
    });
  }

  public get baseUrl(): string {
    return `http://127.0.0.1:${(this.#server.address() as AddressInfo).port}`;
  }

  public async start(): Promise<void> {
    await new Promise<void>(resolve => this.#server.listen(0, '127.0.0.1', resolve));
  }

  public async stop(): Promise<void> {
    await new Promise(resolve => this.#server.close(resolve));
  }

  public addLightweightTag(name: string, commit: string): void {
    this.refs.set(`refs/tags/${name}`, { type: 'commit', sha: commit });
  }

  public addAnnotatedTag(name: string, object: GitObject, message: string): string {
    const sha = this.#addTagObject(object, message);
    this.refs.set(`refs/tags/${name}`, { type: 'tag', sha });
    return sha;
  }

  #addTagObject(object: GitObject, message: string): string {
    const sha = createHash('sha1').update(`${object.sha}\n${message}\n${this.tags.size}`).digest('hex');
    this.tags.set(sha, { object, message });
    return sha;
  }

  async #handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const chunks: Buffer[] = [];
    for await (const chunk of request) {
      chunks.push(chunk as Buffer);
    }
    const text = Buffer.concat(chunks).toString('utf8');
    const url = new URL(request.url ?? '/', this.baseUrl);
    const received: ReceivedRequest = {
      method: request.method ?? 'GET',
      path: decodeURIComponent(url.pathname.replace(/^\/repos\/owner\/repo\/git\//, '')),
      body: text ? (JSON.parse(text) as Record<string, unknown>) : undefined,
    };
    this.received.push(received);
    const { status, body, headers } = this.intercept?.(received) ?? this.#reply(received, url);
    response.writeHead(status, { 'content-type': 'application/json', ...headers });
    response.end(JSON.stringify(body));
  }

  #reply({ method, path, body = {} }: ReceivedRequest, url: URL): Reply {
    const route = `${method} ${path.replace(/\/.*$/, '/')}`;
    switch (route) {
      case 'GET ref/': {
        return this.#getRef(`refs/${path.slice('ref/'.length)}`);
      }
      case 'GET tags/': {
        const tag = this.tags.get(path.slice('tags/'.length));
        return tag ? { status: 200, body: tag } : NOT_FOUND;
      }
      case 'POST tags': {
        const sha = this.#addTagObject({ type: String(body.type), sha: String(body.object) }, String(body.message));
        return { status: 201, body: { sha } };
      }
      case 'POST refs': {
        return this.#createRef(String(body.ref), String(body.sha));
      }
      case 'PATCH refs/': {
        this.refs.set(path, this.#objectOf(String(body.sha)));
        return { status: 200, body: { ref: path } };
      }
      case 'GET matching-refs/': {
        return this.#listMatchingRefs(`refs/${path.slice('matching-refs/'.length)}`, url);
      }
      default: {
        return NOT_FOUND;
      }
    }
  }

  #getRef(ref: string): Reply {
    const object = this.refs.get(ref);
    return object ? { status: 200, body: { ref, object } } : NOT_FOUND;
  }

  #createRef(ref: string, sha: string): Reply {
    if (this.refs.has(ref)) {
      return { status: 422, body: { message: 'Reference already exists' } };
    }
    this.refs.set(ref, this.#objectOf(sha));
    return { status: 201, body: { ref } };
  }

  #listMatchingRefs(prefix: string, url: URL): Reply {
    const all = [...this.refs.keys()].filter(ref => ref.startsWith(prefix)).map(ref => ({ ref }));
    const page = Number(url.searchParams.get('page') ?? '1');
    const body = all.slice((page - 1) * this.pageSize, page * this.pageSize);
    const next = `<${this.baseUrl}${url.pathname}?page=${page + 1}>; rel="next"`;
    return page * this.pageSize < all.length ? { status: 200, body, headers: { link: next } } : { status: 200, body };
  }

  #objectOf(sha: string): GitObject {
    return { type: this.tags.has(sha) ? 'tag' : 'commit', sha };
  }
}
