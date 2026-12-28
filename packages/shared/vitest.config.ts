import { defineConfig } from 'vitest/config';

// Mặc định 5 giây là quá ngắn khi mọi gói cùng chạy test trên máy chậm.
export default defineConfig({ test: { testTimeout: 60_000 } });
