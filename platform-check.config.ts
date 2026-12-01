/* eslint-disable n/no-missing-import */
import { defineConfig } from './packages/platform-check-cli/dist/index.js';

export default defineConfig({
  droppedNodeLines: [
    {
      major: 22,
      reason: 'Dropped a few months before its end of life on 2027-04-30 (simbo/packages#16).',
    },
  ],
});
