import { QueryClient } from '@tanstack/react-query';
import { ConnectionError } from './connection-error.ts';

/**
 * `networkMode: 'always'`: mất mạng thì báo lỗi ngay. Mặc định của thư viện là xếp hàng chờ có mạng rồi tự gửi,
 * nên một lần xóa hẳn đã bấm Hủy vẫn có thể chạy sau đó.
 */
export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        networkMode: 'always',
        refetchOnReconnect: true,
        // Lỗi mà API đã trả lời thì gửi lại cũng vậy.
        retry: (count, error) => error instanceof ConnectionError && count < 2,
      },
      mutations: { networkMode: 'always' },
    },
  });
