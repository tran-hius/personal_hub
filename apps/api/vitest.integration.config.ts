import { defineConfig } from 'vitest/config';

// Cần MongoDB đang chạy (`pnpm db:up`), nên không nằm trong `pnpm test`.
export default defineConfig({
  test: { include: ['tests/integration/**/*.test.ts'], testTimeout: 20_000, hookTimeout: 20_000 },
});
