/* eslint-disable n/no-missing-import */
import { readFile } from 'node:fs/promises';

import {
  defineConfig,
  type TemplateData,
  type WorkspaceMetadata,
} from './packages/monorepo-packages-list-cli/dist/index.js';

// The TypeDoc site documents exactly the packages it depends on.
const { dependencies: DOCUMENTED_PACKAGES } = JSON.parse(
  await readFile(new URL('sites/packages-typedocs/package.json', import.meta.url), 'utf8'),
) as { dependencies: Record<string, string> };

export default defineConfig([
  {
    targetFile: 'README.md',
    templateFn: () => '',
    delimiter: '',
    before: (workspaces: WorkspaceMetadata[]): string => {
      const count = workspaces.length;
      return `There ${count === 1 ? 'is' : 'are'} currently _**${count}**_ package${count === 1 ? '' : 's'} managed in this repository.`;
    },
  },
  {
    targetFile: 'PACKAGES.md',

    sortCompareFn: (a: WorkspaceMetadata, b: WorkspaceMetadata): number => a.title.localeCompare(b.title),

    templateFn: async (workspace: WorkspaceMetadata, data: TemplateData): Promise<string> => {
      const { name, title, version, description, relativePath } = workspace;
      const { repoUrlFn, packageUrlFn, docsUrlFn, readmeUrlFn, changelogUrlFn } = data as Required<TemplateData>;

      const repoUrl = await repoUrlFn(workspace);
      const packageUrl = await packageUrlFn(workspace);
      const docsUrl = await docsUrlFn(workspace);
      const readmeUrl = await readmeUrlFn(workspace);
      const changelogUrl = await changelogUrlFn(workspace);

      const folder = repoUrl ? `[**\`./${relativePath}\`**](${repoUrl})` : `**\`./${relativePath}\`**`;
      const pkg = packageUrl ? `[\`${name}\`](${packageUrl})` : `\`${name}\``;

      const links: string[] = [];
      if (readmeUrl) links.push(`[README.md](${readmeUrl})`);
      if (changelogUrl) links.push(`[CHANGELOG.md](${changelogUrl})`);
      if (docsUrl) links.push(`[Documentation](${docsUrl})`);

      return [
        `- ### **${title}**`,
        `  > ${description}`,
        `  📂 ${folder}`,
        `  📦 ${pkg} @ \`${version}\``,
        ...(links.length > 0 ? [`  ${links.join('\u{A0}\u{A0}•\u{A0} ')}`] : []),
      ].join('\n\n');
    },

    templateData: {
      repoUrlFn: (workspace: WorkspaceMetadata) =>
        `https://github.com/simbo/packages/tree/main/${workspace.relativePath}/`,

      packageUrlFn: (workspace: WorkspaceMetadata): string | undefined => {
        if (workspace.private) return;
        return `https://www.npmjs.com/package/${workspace.name}`;
      },

      docsUrlFn: (workspace: WorkspaceMetadata): string | undefined => {
        if (!Object.hasOwn(DOCUMENTED_PACKAGES, workspace.name)) return;
        return `https://simbo.de/packages/modules/${workspace.name.replaceAll(/[^\da-z-]/gi, '_')}/`;
      },

      readmeUrlFn: (workspace: WorkspaceMetadata) =>
        `https://github.com/simbo/packages/blob/main/${workspace.relativePath}/README.md`,

      changelogUrlFn: (workspace: WorkspaceMetadata) =>
        `https://github.com/simbo/packages/blob/main/${workspace.relativePath}/CHANGELOG.md`,
    },
  },
]);
