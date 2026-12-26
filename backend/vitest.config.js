import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: './tests/globalSetup.js',
    setupFiles: './tests/setup.js',
    // All files share one database, so they run one after another.
    fileParallelism: false,
    testTimeout: 20_000,
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: 'set-by-globalSetup',
      JWT_SECRET: 'only-used-by-the-automated-tests-123456',
    },
  },
});
