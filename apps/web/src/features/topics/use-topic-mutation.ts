import { useMutation, useQueryClient } from '@tanstack/react-query';
import { articleKeys, siteBuildKey, topicKeys } from '../articles/article-keys.ts';

/** Mọi thay đổi chủ đề đều làm cũ danh sách chủ đề, danh sách bài và trạng thái trang công khai. */
export function useTopicMutation<Input>(change: (input: Input) => Promise<unknown>) {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all(
      [topicKeys.all, articleKeys.lists, siteBuildKey].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
  return useMutation({
    mutationFn: change,
    onSuccess: refresh,
    onError: () => {
      void refresh();
    },
  });
}
