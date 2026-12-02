#!/usr/bin/env node
import { gracefulExit } from '@simbo/graceful-exit';

import { pnpmLicenseCheckCli } from './pnpm-license-check-cli.js';

try {
  await gracefulExit(undefined, await pnpmLicenseCheckCli());
} catch (error) {
  await gracefulExit(error, 2);
}
