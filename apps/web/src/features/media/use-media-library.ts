import { useQuery } from '@tanstack/react-query';
import { mediaLibraryApi } from '../../services/insights-api.ts';

/** Nơi dùng ảnh đổi theo từng lần lưu bài, nên mở ra là tải lại. */
export const useMediaLibrary = (page: number) =>
  useQuery({
    queryKey: ['media', page],
    queryFn: () => mediaLibraryApi.list(page),
    refetchOnMount: 'always',
  });
