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
      '--remotes',
      '--not',
      '--end-of-options',
      'HEAD',
    ]);
    expect(toRevisionArguments({ include: ['HEAD'], excludeRemoteBranches: { except: [] } }, remoteBranches)).toEqual([
      '--not',
      '--remotes',
      '--not',
      '--end-of-options',
      'HEAD',
    ]);
  });

  it('excepts branches and the HEAD of every remote by exact patterns', () => {
    expect(
      toRevisionArguments({ include: ['HEAD'], excludeRemoteBranches: { except: ['main', '*'] } }, remoteBranches),
    ).toEqual([
      '--not',
      '--exclude=origin/HEAD',
      '--exclude=team/upstream/HEAD',
      '--exclude=origin/main',
      '--exclude=team/upstream/main',
      '--remotes',
      '--not',
      '--end-of-options',
      'HEAD',
    ]);
  });

  it('throws a TypeError for a remote-tracking branch that could widen a pattern', () => {
    const except = { except: ['main'] };

    expect(() =>
      toRevisionArguments({ include: ['HEAD'], excludeRemoteBranches: except }, [
        { remote: 'origin', name: '*', ref: 'refs/remotes/origin/*' },
      ]),
    ).toThrow(new TypeError('Invalid remote-tracking branch "refs/remotes/origin/*".'));
    expect(() =>
      toRevisionArguments({ include: ['HEAD'], excludeRemoteBranches: except }, [
        { remote: '*', name: 'main', ref: 'refs/remotes/origin/main' },
      ]),
    ).toThrow(TypeError);
  });

  it('ignores the remote-tracking branches without except', () => {
    const invalid: RemoteBranch[] = [{ remote: '*', name: '*', ref: '*' }];

    expect(toRevisionArguments({ include: ['HEAD'], excludeRemoteBranches: true }, invalid)).toEqual([
      '--not',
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
