import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mergeConfig, normalizePath } from 'vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import eclTwig from '@ecl/storybook-config/twig';

const require = createRequire(import.meta.url);
const packagePath = (name) =>
  path.dirname(require.resolve(`${name}/package.json`));
const configDir = fileURLToPath(new URL('.', import.meta.url));
const edsRoot = path.resolve(configDir, '../..');
const repositoryRoot = path.resolve(edsRoot, '../..');

const isProd = process.env.NODE_ENV === 'production';
const outputFolder = isProd ? 'dist' : 'build';

export default {
  framework: packagePath('@storybook/html-vite'),
  stories: ['../../foundations/*.story.js', '../../components/*/*.story.js'],
  addons: [
    packagePath('@storybook/addon-docs'),
    packagePath('@storybook/addon-a11y'),
    packagePath('@storybook/addon-themes'),
    packagePath('storybook-dark-mode'),
    require.resolve('@ecl/storybook-addon-notes/preset'),
    require.resolve('@ecl/storybook-addon-code/preset'),
    require.resolve('@ecl/storybook-addon-preview-width/preset'),
  ],
  // Unlike ec/eu, the preset output is also bundled in production builds, so
  // the EDS Storybook is self-contained (see src/eds/scripts/dist.sh).
  staticDirs: [
    path.resolve(edsRoot, 'preset', outputFolder),
    path.resolve(configDir, '../public'),
  ],
  async viteFinal(config) {
    return mergeConfig(config, {
      // Do not pick up the documentation website's Vite configuration.
      configFile: false,
      plugins: [
        eclTwig({ ecl: [path.resolve(edsRoot, 'components')] }),
        nodePolyfills({ globals: { process: false } }),
      ],
      resolve: {
        // Same shim aliasing as @ecl/storybook-config (see its main.mjs).
        alias: ['buffer', 'global', 'process'].map((name) => {
          const shim = `vite-plugin-node-polyfills/shims/${name}`;
          return {
            find: shim,
            replacement: fileURLToPath(import.meta.resolve(shim)),
          };
        }),
        dedupe: ['react', 'react-dom'],
      },
      server: { fs: { allow: [normalizePath(repositoryRoot)] } },
    });
  },
};
