import { articlesApi } from '../../services/articles-api.ts';
import { assistantSettingsApi } from '../../services/assistant-settings-api.ts';
import type { Attachment } from './attachment.ts';

/** Một dòng trong danh sách `@` hoặc `/`. Chọn thì nó thành thứ gửi kèm. */
export type Suggestion = Attachment & { note: string };
const POSTS = 100;

export async function loadPosts(): Promise<Suggestion[]> {
  const { data } = await articlesApi.list({ page: 1, pageSize: POSTS });
  return data.map(({ id, title, status }) => ({
    kind: 'post',
    name: title || 'Untitled',
    value: id,
    note: status === 'published' ? 'Published' : 'Draft',
  }));
}

/** Chỉ các kỹ năng đang bật, vì trợ lý không đọc được cái đã tắt. */
export async function loadSkills(): Promise<Suggestion[]> {
  const { skills } = await assistantSettingsApi.get();
  return skills
    .filter(({ isEnabled }) => isEnabled)
    .map(({ name, description }) => ({ kind: 'skill', name, value: name, note: description }));
}
