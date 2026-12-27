import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { articleKeys, siteBuildKey } from './article-keys.ts';

/**
 * Gọi sau mọi thay đổi của một bài: danh sách bài, thùng rác và trạng thái trang công khai đều đã cũ.
 * Chỉ đợi khi phải có danh sách mới rồi mới cho bấm tiếp. Khi báo lỗi thì không đợi, để lỗi hiện ra ngay.
 */
export function useRefreshArticles() {
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: articleKeys.lists }),
        queryClient.invalidateQueries({ queryKey: siteBuildKey }),
      ]),
    [queryClient],
  );
}
