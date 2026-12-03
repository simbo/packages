#!/usr/bin/env node
import { gracefulExit } from '@simbo/graceful-exit';

import { packageArchiveCli } from './package-archive-cli.js';

try {
  await gracefulExit(undefined, await packageArchiveCli());
} catch (error) {
  await gracefulExit(error, 2);
}
