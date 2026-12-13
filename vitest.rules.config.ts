import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: [
      'tests/firestore.rules.test.ts',
      'tests/business.emulator.test.ts',
      'tests/links.emulator.test.ts',
      'tests/assets.emulator.test.ts',
      'tests/distribution.emulator.test.ts',
    ],
    testTimeout: 15_000,
    hookTimeout: 15_000,
    fileParallelism: false,
  },
});
