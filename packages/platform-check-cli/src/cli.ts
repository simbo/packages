#!/usr/bin/env node
import { gracefulExit } from '@simbo/graceful-exit';

import { platformCheckCli } from './platform-check-cli.js';

try {
  await gracefulExit(undefined, await platformCheckCli());
} catch (error) {
  await gracefulExit(error, 2);
}
