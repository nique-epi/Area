const expoPreset = require('jest-expo/jest-preset');

const ESM_PACKAGES = [
  '@gluestack-ui',
  '@legendapp',
  'uniwind',
  'better-auth',
  '@better-auth',
  '@better-fetch',
  'better-call',
  'nanostores',
  'jose',
  'defu',
  'rou3',
  'uncrypto',
  'kysely',
  'zod',
];

// gluestack-ui, Uniwind and Legend Motion ship untranspiled ESM: let Babel
// transform them on top of the packages jest-expo already allows.
const [nodeModulesPattern, ...otherPatterns] =
  expoPreset.transformIgnorePatterns;
const {
  '\\.[jt]sx?$': [babelJest, babelOptions],
  ...assetTransforms
} = expoPreset.transform;

module.exports = {
  preset: 'jest-expo',
  testTimeout: 20000,
  setupFiles: ['<rootDir>/jest.setup.ts'],
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/src/__tests__/support/',
  ],
  transform: {
    ...assetTransforms,
    '\\.m?[jt]sx?$': [
      babelJest,
      {
        ...babelOptions,
        caller: { ...babelOptions.caller, supportsReactCompiler: true },
      },
    ],
    '\\.css$': '<rootDir>/src/__tests__/support/css-transform.js',
  },
  transformIgnorePatterns: [
    nodeModulesPattern.replace('(?!(', `(?!(${ESM_PACKAGES.join('|')}|`),
    ...otherPatterns,
  ],
};
