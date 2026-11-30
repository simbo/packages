import data from './data.json';
import { name } from './data.json';
import attributed from './data.json' with { type: 'json' };
import quoted from './data.json' with { 'type': 'json' };
import other from './data.json' with { foo: 'json' };
import type Data from './data.json';
import { type Name } from './data.json';
import url from './data.json?url';
import text from './data.txt';

export * from './data.json';
export * from './data.json' with { type: 'json' };
export { default as reexported } from './data.json';
export { default as attributedReexport } from './data.json' with { type: 'json' };
export type { default as DataType } from './data.json';

export const loaded = await import('./data.json');
export const empty = await import('./data.json', {});
export const nested = await import('./data.json', { foo: { type: 'json' } });
export const dynamic = await import('./data.json', { with: { type: 'json' } });
export const dynamicQuoted = await import('./data.json', { 'with': { 'type': 'json' } });
export const query = await import('./data.json?raw');

export const all = { data, name, attributed, quoted, other, url, text };
export type Types = [Data, Name];
