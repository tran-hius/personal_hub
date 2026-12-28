import type { Settings } from '@personal-hub/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { isApiError } from '../../services/api-error.ts';
import { settingsApi } from '../../services/site-api.ts';
import { siteBuildKey } from '../articles/article-keys.ts';
import { hasChanges, mergeAfterSave, pickChanges } from '../editor/field-changes.ts';

export type SettingsFields = Pick<
  Settings,
  'defaultSort' | 'aboutContent' | 'slogan' | 'intro' | 'nowLearning'
>;

const toFields = ({
  defaultSort,
  aboutContent,
  slogan,
  intro,
  nowLearning,
}: Settings): SettingsFields => ({
  defaultSort,
  aboutContent,
  slogan,
  intro,
  nowLearning,
});

/** Hai tab cùng sửa thì lần lưu sau bị máy chủ từ chối, và chủ trang chọn giữ bản nào. */
export function useSettingsForm(initial: Settings) {
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(initial);
  const [fields, setFields] = useState(() => toFields(initial));

  const save = useMutation({
    mutationFn: async (version: number) => {
      const next = await settingsApi.update({ version, ...pickChanges(toFields(saved), fields) });
      setSaved(next);
      setFields((current) => mergeAfterSave(fields, current, toFields(next)));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: siteBuildKey });
    },
  });
  const resolve = useMutation({
    mutationFn: async (keep: 'theirs' | 'mine') => {
      const latest = await settingsApi.get();
      if (keep === 'mine') return void (await save.mutateAsync(latest.version));
      setSaved(latest);
      setFields(toFields(latest));
      save.reset();
    },
  });

  return {
    fields,
    isDirty: hasChanges(toFields(saved), fields),
    isPending: save.isPending || resolve.isPending,
    hasConflict: isApiError(save.error, 'VERSION_CONFLICT'),
    error: resolve.error ?? save.error,
    setField: (change: Partial<SettingsFields>) => {
      setFields((current) => ({ ...current, ...change }));
    },
    save: () => {
      save.mutate(saved.version);
    },
    resolve: resolve.mutate,
  };
}
