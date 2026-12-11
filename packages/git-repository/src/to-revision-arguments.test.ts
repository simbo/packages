import { describe, expect, it } from 'vitest';

import type { RemoteBranch } from './git-repository.types.js';
import { toRevisionArguments } from './to-revision-arguments.js';

const remoteBranches: RemoteBranch[] = [
  { remote: 'origin', name: 'main', ref: 'refs/remotes/origin/main' },
  { remote: 'origin', name: 'feature/main', ref: 'refs/remotes/origin/feature/main' },
  { remote: 'team/upstream', name: 'main', ref: 'refs/remotes/team/upstream/main' },
];

describe('toRevisionArguments', () => {
  it('places all revisions after --end-of-options and excludes with a leading caret', () => {
    expect(toRevisionArguments({ include: ['HEAD', '-dash'], exclude: ['--all'] }, [])).toEqual([
      '--end-of-options',
      'HEAD',
      '-dash',
      '^--all',
    ]);
  });

  it('excludes all remote-tracking branches', () => {
    expect(toRevisionArguments({ include: ['HEAD'], excludeRemoteBranches: true }, remoteBranches)).toEqual([
      '--not',
      '--exclude=*/HEAD',
      '--remotes',
      '--not',
      '--end-of-options',
      'HEAD',
    ]);
  });

  it('excepts branches by their exact name on every remote', () => {
    expect(
      toRevisionArguments({ include: ['HEAD'], excludeRemoteBranches: { except: ['main', '*'] } }, remoteBranches),
    ).toEqual([
      '--not',
      '--exclude=*/HEAD',
      '--exclude=origin/main',
      '--exclude=team/upstream/main',
      '--remotes',
      '--not',
      '--end-of-options',
      'HEAD',
    ]);
  });

  it('leaves out the remote-tracking branches if excludeRemoteBranches is false', () => {
    expect(toRevisionArguments({ include: ['HEAD'], excludeRemoteBranches: false }, remoteBranches)).toEqual([
      '--end-of-options',
      'HEAD',
    ]);
  });

  it('throws a TypeError for a selection without included revisions', () => {
    expect(() => toRevisionArguments({ include: [] }, [])).toThrow(
      new TypeError('A commit selection must include at least one revision.'),
    );
  });
});
