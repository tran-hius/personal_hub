import type { Config } from '@react-router/dev/config';
import { contentPaths, TOOL_PATHS } from './src/features/site/site-paths.ts';
import { buildSnapshot } from './src/services/snapshot.server.ts';

const snapshot = buildSnapshot();

export default {
  appDirectory: 'src',
  buildDirectory: 'build/react-router',
  // Lúc tạo trang: mọi trang công khai thành HTML có sẵn, không chạy server riêng cho web (ADR-017).
  // Lúc phát triển: đọc API ở mỗi lần mở trang, nên vừa đăng bài là thấy ngay.
  ssr: snapshot === null,
  ...(snapshot && { prerender: [...contentPaths(snapshot), ...TOOL_PATHS] }),
} satisfies Config;
