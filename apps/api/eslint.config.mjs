// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const relativeImport = {
  regex: '^\\.{1,2}/',
  message: 'Import through the @/, @generated/, @test/ or @package.json alias.',
};

export default tseslint.config(
  { ignores: ['dist', 'generated', 'eslint.config.mjs'] },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['src/**/*.ts', 'test/**/*.ts', 'scripts/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [relativeImport] }],
    },
  },
  {
    // The generated Prisma client is reached through a module's models file,
    // never imported directly by repos, services or controllers.
    files: ['src/**/*.ts'],
    ignores: ['src/**/models/*.model.ts', 'src/database/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '**/generated/prisma',
                '**/generated/prisma/**',
                '@generated/prisma',
                '@generated/prisma/**',
              ],
              message:
                'Import Prisma types from the module models file (models/<entity>.model.ts).',
            },
            relativeImport,
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.spec.ts', '**/*.e2e-spec.ts'],
    rules: {
      '@typescript-eslint/unbound-method': 'off',
    },
  },
);
