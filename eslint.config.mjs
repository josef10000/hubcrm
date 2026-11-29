import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

export default defineConfig(
  globalIgnores(['dist/**', 'coverage/**', 'test-results/**', 'playwright-report/**']),
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'no-debugger': 'error',
      'no-unreachable': 'error',
      'no-unsafe-finally': 'error',
      'no-dupe-args': 'error',
      'no-duplicate-case': 'error',
      'no-constant-binary-expression': 'error',
      'no-unsafe-optional-chaining': 'error',
      'react-hooks/rules-of-hooks': 'error',
    },
  },
  {
    files: ['api/public_checkout_metadata.ts', 'api/public_proposal.ts'],
    extends: [tseslint.configs.recommended],
  },
);
