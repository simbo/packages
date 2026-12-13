# GitHub Repository

📦
[**`@simbo/github-repository`**](https://npmjs.com/package/@simbo/github-repository)

Determines the identity of a GitHub repository, its host, owner and name, from a
Git remote or from the environment of a GitHub Actions workflow.

Made for tools that work with a GitHub repository, such as CLIs that call the
GitHub CLI or actions that take a repository input, on github.com or a GitHub
Enterprise Server.

## Features

- Determines the repository from a Git remote, such as `origin`, or from the
  environment of a GitHub Actions workflow

- Keeps the host, so that GitHub Enterprise Server works

- Throws a `GitHubRepositoryError` with a `reason`

Parsing and formatting a repository, `parseGitHubRepository()`,
`parseRemoteUrl()` and `formatGitHubRepository()`, and the type
`GitHubRepository` are in
[`@simbo/github-utils`](https://npmjs.com/package/@simbo/github-utils).

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`. `getRemoteRepository()` requires Git.

## Installation

Install `@simbo/github-repository` from the npm registry:

```bash
npm i @simbo/github-repository
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_github-repository/).

```ts
import {
  getRemoteRepository,
  getWorkflowRepository,
} from '@simbo/github-repository';

await getRemoteRepository({ cwd: '/path/to/repository', remote: 'origin' });
// { host: 'github.com', owner: 'owner', name: 'name' }

getWorkflowRepository(); // in a workflow, from GITHUB_REPOSITORY and GITHUB_SERVER_URL
```

### Repositories

A repository has a `host`, an `owner` and a `name`. Owner, name and host consist
of letters, digits, `_`, `.` and `-`; the name must not be `.` or `..`. The host
is lowercase and may have a port, such as `ghe.example.com:8443` for a GitHub
Enterprise Server.

| Function                  | Input                                                                     | Host                                                  |
| ------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------- |
| `getRemoteRepository()`   | The URL of a Git remote, from `getRemoteUrl()` of `@simbo/git-repository` | From the URL                                          |
| `getWorkflowRepository()` | `GITHUB_REPOSITORY` (`OWNER/NAME`) and `GITHUB_SERVER_URL`                | From `GITHUB_SERVER_URL` with port, else `github.com` |

`getRemoteRepository()` parses the URL with `parseRemoteUrl()` of
`@simbo/github-utils`: HTTPS, SSH and SCP-like URLs with `OWNER/NAME[.git]`.

### Errors

The functions throw a `GitHubRepositoryError` with a `reason` and, where there
is one, the parsed `value`:

| Reason                | Thrown by                 | When                                                                                                           |
| --------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `missing-remote`      | `getRemoteRepository()`   | The remote or the repository does not exist; `cause` holds the `GitRepositoryError` of `@simbo/git-repository` |
| `invalid-remote-url`  | `getRemoteRepository()`   | The URL of the remote is no repository URL                                                                     |
| `missing-environment` | `getWorkflowRepository()` | `GITHUB_REPOSITORY` is not set                                                                                 |
| `invalid-environment` | `getWorkflowRepository()` | `GITHUB_REPOSITORY` or `GITHUB_SERVER_URL` is invalid                                                          |

```ts
import {
  GitHubRepositoryError,
  getRemoteRepository,
} from '@simbo/github-repository';

try {
  await getRemoteRepository();
} catch (error) {
  if (
    error instanceof GitHubRepositoryError &&
    error.reason === 'missing-remote'
  ) {
    // ask for the repository
  }
}
```

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
