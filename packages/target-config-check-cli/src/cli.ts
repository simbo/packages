#!/usr/bin/env node
import { gracefulExit } from '@simbo/graceful-exit';

import { targetConfigCheckCli } from './target-config-check-cli.js';

try {
  await gracefulExit(undefined, await targetConfigCheckCli());
} catch (error) {
  await gracefulExit(error, 2);
}
