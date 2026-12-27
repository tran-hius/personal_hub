import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Băm mật khẩu chậm có chủ ý, nên máy đang bận cần nhiều thời gian hơn mức mặc định.
  test: { include: ['tests/unit/**/*.test.ts'], testTimeout: 20_000 },
});
