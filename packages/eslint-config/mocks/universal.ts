import { readFile } from 'node:fs/promises';

export const url = new URL('https://example.com');
export const cwd = process.cwd();
export const title = document.title;
export const file = readFile('file.txt', 'utf8');
importScripts('worker.js');
