import type { AdminSeries, UpdateSeriesInput } from '@personal-hub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { seriesApi } from '../../services/site-api.ts';
import { seriesKeys, siteBuildKey } from '../articles/article-keys.ts';

export const useSeriesList = () => useQuery({ queryKey: seriesKeys.all, queryFn: seriesApi.list });

/** Đợi có danh sách mới rồi mới cho bấm tiếp, vì mỗi lần sửa phải gửi kèm phiên bản mới nhất. */
export function useSeriesMutation<Input>(change: (input: Input) => Promise<unknown>) {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all(
      [seriesKeys.all, siteBuildKey].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
  return useMutation({
    mutationFn: change,
    onSuccess: refresh,
    onError: () => {
      void refresh();
    },
  });
}

export const useSeriesUpdate = ({ id, version }: AdminSeries) =>
  useSeriesMutation((input: Omit<UpdateSeriesInput, 'version'>) =>
    seriesApi.update(id, { version, ...input }),
  );
