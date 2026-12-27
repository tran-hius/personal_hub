import { fileURLToPath } from 'node:url';
import boundaries from 'eslint-plugin-boundaries';

const rootPath = fileURLToPath(new URL('../../../', import.meta.url));

/** Các file ngay dưới `src/`: lắp ráp các tầng, khởi động máy chủ và dòng lệnh. */
const APP = 'api:app';
const TOOLING = 'api:tooling';

/**
 * Mỗi tầng của `apps/api/src` được import những tầng nào.
 * Khớp với bảng ở mục 4.3 trong docs/ARCHITECTURE.md. Đổi ở đây thì đổi cả ở đó.
 */
const API_LAYERS = {
  routes: ['controllers', 'middlewares', 'validates'],
  controllers: ['services', 'types'],
  services: ['entities', 'interfaces', 'utils', 'types'],
  repositories: ['entities', 'interfaces', 'types'],
  entities: ['types', 'utils'],

  middlewares: ['interfaces', 'utils', 'types'],
  validates: ['utils', 'types'],
  interfaces: ['entities', 'types'],
  config: ['utils', 'types'],
  utils: ['types'],
  types: [],
};

/** Chỉ những nơi này được import thư viện tương ứng. */
const RESTRICTED_PACKAGES = [
  {
    packages: ['express', '@types/express', 'express-serve-static-core'],
    allowedIn: [APP, 'api:routes', 'api:controllers', 'api:middlewares', 'api:tests'],
  },
  {
    packages: ['mongodb', 'bson'],
    allowedIn: ['api:repositories', 'api:config', 'api:tests'],
  },
];

const layerNames = Object.keys(API_LAYERS);
const apiLayers = layerNames.map((name) => `api:${name}`);
const folderTypes = [...apiLayers, 'api:tests', 'web', 'shared', 'config'];
const fileCategories = [APP, TOOLING];

const select = (name) =>
  fileCategories.includes(name) ? { file: { categories: name } } : { element: { type: name } };
const allow = (source, targets) => ({
  from: select(source),
  allow: targets.map((target) => ({ to: select(target) })),
});
const everywhere = [...folderTypes, ...fileCategories];

const policies = [
  ...everywhere.map((source) => ({
    from: select(source),
    allow: { to: { module: { origin: ['external', 'core'] } } },
  })),

  ...layerNames.map((name) =>
    allow(`api:${name}`, ['shared', ...API_LAYERS[name].map((target) => `api:${target}`)]),
  ),
  allow(APP, ['shared', APP, ...apiLayers]),
  allow('api:tests', ['shared', APP, ...apiLayers]),
  allow('web', ['shared']),

  ...RESTRICTED_PACKAGES.flatMap(({ packages, allowedIn }) =>
    everywhere
      .filter((source) => !allowedIn.includes(source))
      .map((source) => ({
        from: select(source),
        disallow: { to: { module: { source: packages } } },
        message: `${source} không được import ${packages[0]}.`,
      })),
  ),
  ...everywhere.map((source) => ({
    from: select(source),
    disallow: { to: { module: { source: ['@personal-hub/web', '@personal-hub/api'] } } },
    message: 'apps/web và apps/api không được import lẫn nhau.',
  })),
];

export const layerRules = {
  files: ['apps/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}'],
  plugins: { boundaries },
  settings: {
    'boundaries/root-path': rootPath,
    'boundaries/elements': [
      ...layerNames.map((name) => ({
        type: `api:${name}`,
        pattern: `apps/api/src/${name}`,
        partialMatch: false,
      })),
      { type: 'api:tests', pattern: 'apps/api/tests', partialMatch: false },
      { type: 'web', pattern: 'apps/web', partialMatch: false },
      { type: 'shared', pattern: 'packages/shared', partialMatch: false },
      { type: 'config', pattern: 'packages/config', partialMatch: false },
    ],
    'boundaries/files': [
      { category: APP, pattern: 'apps/api/src/*.ts' },
      { category: TOOLING, pattern: 'apps/api/*.config.ts' },
    ],
    'boundaries/dependency-nodes': ['import', 'dynamic-import', 'export', 'require'],
    'import/resolver': { node: { extensions: ['.ts', '.tsx', '.js'] } },
  },
  rules: {
    'boundaries/no-unknown-files': 'error',
    'boundaries/dependencies': [
      'error',
      { default: 'disallow', checkAllOrigins: true, checkUnknownLocals: true, policies },
    ],
  },
};
