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
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/core/auth/**', 'src/domains/crm/**', 'src/domains/support/**', 'src/domains/people/**', 'src/domains/nexus/**'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['@auth/contexts/*', '@auth/hooks/*'], message: 'Importe pela API pública @auth.' },
          { group: ['@crm/contexts/*'], message: 'Importe pela API pública @crm.' },
          { group: ['@support/components/*'], message: 'Importe pela API pública @support.' },
          { group: ['@people/components/*'], message: 'Importe pela API pública @people.' },
          { group: ['@nexus/officeRoomSync'], message: 'Importe pela API pública @nexus.' },
          { group: ['@crm/components/notifications/*', '@/domains/crm/services/clientService'], message: 'Importe pela API pública @crm.' },
          { group: ['@/domains/nexus/officeRoomSync'], message: 'Importe pela API pública @nexus.' },
        ],
      }],
    },
  },
  {
    files: ['api/public_checkout_metadata.ts', 'api/public_proposal.ts'],
    extends: [tseslint.configs.recommended],
  },
);
