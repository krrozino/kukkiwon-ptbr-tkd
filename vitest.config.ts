import { defineConfig } from 'vitest/config';
export default defineConfig({
  // PGlite suites own a PostgreSQL WASM instance each; serialize to bound memory.
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'lcovonly', 'json-summary'],
      include: ['src/**/*.{ts,tsx,js,mjs}', 'scripts/**/*.{ts,mjs}'],
    },
    include: ['tests/**/*.test.{ts,mjs}'], testTimeout: 30000, hookTimeout: 120000, maxWorkers: 1 },
});
