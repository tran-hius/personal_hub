import type { TermInput } from '@personal-hub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { glossaryApi } from '../../services/glossary-api.ts';
import { siteBuildKey } from '../articles/article-keys.ts';

const glossaryKey = ['glossary'] as const;

export const useGlossary = () => useQuery({ queryKey: glossaryKey, queryFn: glossaryApi.list });

/** Trang công khai được tạo lại sau mỗi thay đổi, nên trạng thái của nó cũng phải đọc lại. */
function useGlossaryMutation<Input>(change: (input: Input) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: siteBuildKey });
      return queryClient.invalidateQueries({ queryKey: glossaryKey });
    },
  });
}

/** `id` trống là thêm mục mới. */
export const useSaveTerm = (id?: string) =>
  useGlossaryMutation((input: TermInput) =>
    id === undefined ? glossaryApi.add(input) : glossaryApi.edit(id, input),
  );

export const useRemoveTerm = () => useGlossaryMutation(glossaryApi.remove);
