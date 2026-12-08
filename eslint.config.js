import js from '@eslint/js';
import checkFile from 'eslint-plugin-check-file';
import prettierConfig from 'eslint-config-prettier/flat';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const SOURCE_FILES = ['**/*.{js,ts,tsx}'];
const PACKAGE_DIRS = ['client', 'server', 'shared'];

const namingConventionRule = [
  'error',
  { selector: 'default', format: ['camelCase'] },
  {
    selector: 'variable',
    format: ['camelCase', 'UPPER_CASE', 'PascalCase'],
    leadingUnderscore: 'allow',
  },
  { selector: 'function', format: ['camelCase', 'PascalCase'] },
  { selector: 'parameter', format: ['camelCase'], leadingUnderscore: 'allow' },
  { selector: 'typeLike', format: ['PascalCase'] },
  {
    selector: 'interface',
    format: ['PascalCase'],
    custom: { regex: '^I[A-Z]', match: false },
  },
  { selector: 'property', format: null },
  { selector: 'import', format: null },
];

export default defineConfig([
  globalIgnores(['**/node_modules/', '**/dist/', '**/coverage/', '.claude/']),

  {
    files: SOURCE_FILES,
    extends: [js.configs.recommended, tseslint.configs.recommended],
    rules: {
      '@typescript-eslint/naming-convention': namingConventionRule,
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
      eqeqeq: ['error', 'always'],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },

  {
    files: PACKAGE_DIRS.map((dir) => `${dir}/**/*.{js,ts,tsx}`),
    ignores: ['**/*.d.ts', 'client/src/main.tsx'],
    plugins: { 'check-file': checkFile },
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        {
          '**/*.tsx': 'PASCAL_CASE',
          '**/*.{js,ts}': 'CAMEL_CASE',
        },
        { ignoreMiddleExtensions: true },
      ],
      'check-file/folder-naming-convention': [
        'error',
        Object.fromEntries(PACKAGE_DIRS.map((dir) => [`${dir}/**/`, 'KEBAB_CASE'])),
      ],
    },
  },

  {
    files: ['client/**/*.{ts,tsx}'],
    extends: [
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: { globals: globals.browser },
  },

  {
    files: ['server/**/*.ts', 'shared/**/*.ts', '*.{js,ts}'],
    languageOptions: { globals: globals.node },
  },

  prettierConfig,
]);
