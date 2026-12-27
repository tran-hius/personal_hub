import type {
  AiAccount,
  AssistantSettings,
  CreateSkillInput,
  InstallPluginInput,
  WriterSkill,
} from '@personal-hub/shared';
import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { readPluginFolder } from '../src/features/assistant-settings/plugin-folder.ts';
import { parseSkillFile } from '../src/features/assistant-settings/skill-file.ts';
import WriterPage from '../src/pages/admin/writer.tsx';
import { failure, fakeApi, ok, type Call } from './support/fake-api.ts';
import { renderAdmin } from './support/render-admin.tsx';

const PATH = '/api/admin/assistant/settings';
const user = userEvent.setup();
const NO_KEY: AiAccount = { keySource: null, keyHint: null, model: 'flash' };
const WITH_KEY: AiAccount = { ...NO_KEY, keySource: 'saved', keyHint: '7890' };
const EMPTY: AssistantSettings = {
  service: 'gemini',
  accounts: { gemini: NO_KEY, claude: { ...NO_KEY, model: 'haiku' } },
  plugins: [],
  skills: [],
};
const READY: AssistantSettings = { ...EMPTY, accounts: { ...EMPTY.accounts, gemini: WITH_KEY } };
const SKILL: WriterSkill = {
  id: 'a'.repeat(24),
  name: 'Giọng văn',
  description: 'Khi viết bài',
  content: 'Viết ngắn',
  plugin: null,
  isEnabled: true,
  updatedAt: '2026-12-27T00:00:00.000Z',
};

/** Máy chủ giả giữ thiết lập, và chỉ nhận đúng một khóa. */
function serve(initial: AssistantSettings) {
  let settings = initial;
  const save = (change: Partial<AssistantSettings>) => {
    settings = { ...settings, ...change };
    return ok(settings);
  };
  const setAccount = (service: 'gemini' | 'claude', change: Partial<AiAccount>) => ({
    accounts: { ...settings.accounts, [service]: { ...settings.accounts[service], ...change } },
  });
  const saveKey = (service: 'gemini' | 'claude') => (call: Call) =>
    bodyOf<{ apiKey: string }>(call).apiKey === 'khoa-dung'
      ? save({ service, ...setAccount(service, { keySource: 'saved', keyHint: 'dung' }) })
      : failure(422, 'ASSISTANT_KEY_REJECTED');
  const bodyOf = <T,>({ body }: Call) => body as T;
  return fakeApi({
    [`GET ${PATH}`]: () => ok(settings),
    [`PUT ${PATH}/service`]: (call) => save(bodyOf<Pick<AssistantSettings, 'service'>>(call)),
    [`GET ${PATH}/accounts/claude/models`]: () => ok([{ id: 'haiku', name: 'Haiku' }]),
    [`GET ${PATH}/accounts/gemini/models`]: () =>
      ok([
        { id: 'flash', name: 'Flash' },
        { id: 'lite', name: 'Lite' },
      ]),
    'GET /api/admin/assistant': () => ok({ isReady: true, model: 'flash' }),
    [`PUT ${PATH}/accounts/gemini/key`]: saveKey('gemini'),
    [`PUT ${PATH}/accounts/claude/key`]: saveKey('claude'),
    [`DELETE ${PATH}/accounts/gemini/key`]: () =>
      save(setAccount('gemini', { keySource: null, keyHint: null })),
    [`PUT ${PATH}/plugins`]: (call) => {
      const { skills, ...plugin } = bodyOf<InstallPluginInput>(call);
      return save({
        plugins: [{ ...plugin, installedAt: SKILL.updatedAt }],
        skills: skills.map((skill, index) => ({
          ...SKILL,
          ...skill,
          id: String(index).repeat(24),
          name: `${plugin.name}:${skill.name}`,
          plugin: plugin.name,
        })),
      });
    },
    [`PATCH ${PATH}/plugins/viet-bai`]: (call) =>
      save({ skills: settings.skills.map((skill) => ({ ...skill, ...bodyOf<object>(call) })) }),
    [`DELETE ${PATH}/plugins/viet-bai`]: () => save({ plugins: [], skills: [] }),
    [`POST ${PATH}/skills`]: (call) =>
      save({ skills: [{ ...SKILL, ...bodyOf<CreateSkillInput>(call) }] }),
    [`PATCH ${PATH}/skills/${SKILL.id}`]: (call) =>
      save({ skills: [{ ...SKILL, ...bodyOf<Partial<WriterSkill>>(call) }] }),
    [`DELETE ${PATH}/skills/${SKILL.id}`]: () => save({ skills: [] }),
  });
}
const open = (settings: AssistantSettings) => {
  const api = serve(settings);
  renderAdmin('/admin/writer', <WriterPage />);
  return api;
};
const button = (name: string) => screen.findByRole('button', { name });
const isLit = () => document.querySelector('.writing-desk')?.getAttribute('data-lit');

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('nhập khóa sai thì báo, khóa đúng thì đèn sáng và khóa không còn trên trang', async () => {
  open(EMPTY);
  const field = await screen.findByLabelText<HTMLInputElement>('Gemini API key');
  expect([field.type, isLit()]).toEqual(['password', 'false']);
  await user.type(field, 'khoa-sai');
  await user.click(await button('Save key'));
  expect(await screen.findByRole('alert')).toBeTruthy();
  await user.clear(field);
  await user.type(field, 'khoa-dung');
  await user.click(await button('Save key'));
  expect(await screen.findByText('dung')).toBeTruthy();
  expect(isLit()).toBe('true');
  expect(document.body.innerHTML).not.toContain('khoa-dung');
});

test('xóa khóa phải xác nhận, rồi đèn tắt', async () => {
  open(READY);
  await user.click(await button('Remove key'));
  const [, confirm] = [await screen.findByRole('dialog'), await button('Remove key')];
  await user.click(confirm);
  await waitFor(() => {
    expect(isLit()).toBe('false');
  });
});

test('khóa nằm trong .env thì nói rõ, và không có nút xóa', async () => {
  open({
    ...READY,
    accounts: { ...READY.accounts, gemini: { ...WITH_KEY, keySource: 'env' } },
  });
  expect(await button('Use another key')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Remove key' })).toBeNull();
});

test('nhập SKILL.md thì điền sẵn ba ô, thêm xong có một cuốn sách trên kệ', async () => {
  const api = open(READY);
  await user.click(await button('Add skill'));
  const file = new File(
    ['---\nname: scroll\ndescription: "Khi thiết kế"\n---\n\n# Bước 1'],
    'SKILL.md',
  );
  await user.upload(screen.getByLabelText('SKILL.md file'), file);
  await waitFor(() => {
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('scroll');
  });
  await user.click(screen.getAllByRole('button', { name: 'Add skill' }).at(-1) as HTMLElement);
  expect(await screen.findByRole('heading', { name: 'scroll' })).toBeTruthy();
  expect(api.sent(`POST ${PATH}/skills`)[0]?.body).toEqual({
    name: 'scroll',
    description: 'Khi thiết kế',
    content: '# Bước 1',
  });
  expect(document.querySelectorAll('.skill-book')).toHaveLength(1);
});

test('tắt và xóa kỹ năng', async () => {
  const api = open({ ...READY, skills: [SKILL] });
  await user.click(await screen.findByRole('switch', { name: 'Use "Giọng văn"' }));
  await waitFor(() => {
    expect(document.querySelector('.skill-book')?.getAttribute('data-on')).toBe('false');
  });
  expect(api.sent(`PATCH ${PATH}/skills/${SKILL.id}`)[0]?.body).toEqual({ isEnabled: false });
  await user.click(await button('Delete "Giọng văn"'));
  await user.click(await button('Delete skill'));
  expect(await screen.findByText(/No skills of your own yet/)).toBeTruthy();
});

test.each([
  [
    '---\nname: a\ndescription: mô tả\n---\nThân',
    { name: 'a', description: 'mô tả', content: 'Thân' },
  ],
  [
    '---\nname: a\ndescription: >\n  nhiều dòng\n---\nThân',
    { name: 'a', description: 'nhiều dòng', content: 'Thân' },
  ],
  [
    "---\r\nname: a # ghi chú\r\ndescription: 'don''t'\r\n---  \r\nThân",
    { name: 'a', description: "don't", content: 'Thân' },
  ],
  [
    '---\n# đầu file\nname: "a b"\ndescription: dòng một\n  dòng hai\nlicense: MIT\n---\nThân',
    { name: 'a b', description: 'dòng một dòng hai', content: 'Thân' },
  ],
  [
    '---\ndescription: >2-\n  đoạn một\n\n  đoạn hai\nname: a\n---\nThân',
    { name: 'a', description: 'đoạn một đoạn hai', content: 'Thân' },
  ],
  ['Chỉ có chữ', { name: 'giong-van', description: '', content: 'Chỉ có chữ' }],
])('đọc file kỹ năng: mẫu %#', (text, expected) => {
  expect(parseSkillFile(text, 'giong-van.md')).toEqual(expected);
});

test('xem Claude khi chưa có khóa thì vẫn dùng Gemini, lưu khóa xong mới chuyển', async () => {
  const api = open(READY);
  await user.click(await screen.findByRole('radio', { name: /Claude/ }));
  expect(await screen.findByText(/keeps using Gemini until you save a Claude key/)).toBeTruthy();
  expect(screen.getByRole('radio', { name: /Gemini ?\(in use\)/ })).toBeTruthy();
  expect(isLit()).toBe('true');
  await user.type(await screen.findByLabelText('Claude API key'), 'khoa-dung');
  await user.click(await button('Save key'));
  expect(await screen.findByText(/Ready to write with haiku/)).toBeTruthy();
  expect(api.sent(`PUT ${PATH}/service`)).toHaveLength(0);
  await user.click(screen.getByRole('radio', { name: /Gemini/ }));
  expect(await screen.findByText(/Ready to write with flash/)).toBeTruthy();
  expect(api.sent(`PUT ${PATH}/service`)[0]?.body).toEqual({ service: 'gemini' });
});

const skillText = (name: string) => `---\nname: ${name}\ndescription: Khi cần\n---\nNội dung`;
/** Trình duyệt ghi đường dẫn trong thư mục đã chọn vào `webkitRelativePath`. */
const folderOf = (files: Record<string, string>) =>
  Object.entries(files).map(([path, text]) => {
    const file = new File([text], path.split('/').at(-1) ?? '');
    Object.defineProperty(file, 'webkitRelativePath', { value: path });
    return file;
  });
const PLUGIN_FOLDER = {
  'tai-ve/.claude-plugin/plugin.json': JSON.stringify({ name: 'viet-bai', version: '1.2.0' }),
  'tai-ve/skills/dan-y/SKILL.md': skillText('dan-y'),
  'tai-ve/skills/giong-van/SKILL.md': skillText('giong-van'),
  'tai-ve/skills/giong-van/ghi-chu.md': 'không lấy',
  'tai-ve/tests/SKILL.md': skillText('khong-lay'),
  'tai-ve/hooks/hooks.json': '{}',
};

test('thêm plugin: xem trước, thấy từng kỹ năng, tắt cả gói, rồi gỡ', async () => {
  const api = open(READY);
  await user.click(await button('Add plugin'));
  await user.upload(screen.getByLabelText('Plugin folder'), folderOf(PLUGIN_FOLDER));
  const preview = await screen.findByRole('region', { name: 'What will be added' });
  expect(preview.textContent).toMatch(/viet-bai 1\.2\.0.*2 skills.*hooks/);
  await user.click(screen.getAllByRole('button', { name: 'Add plugin' }).at(-1) as HTMLElement);
  expect(await screen.findByText(/Version 1\.2\.0, 2 of 2 skills on/)).toBeTruthy();
  expect(api.sent(`PUT ${PATH}/plugins`)[0]?.body).toMatchObject({
    name: 'viet-bai',
    skills: [{ name: 'dan-y' }, { name: 'giong-van' }],
  });
  expect(document.querySelectorAll('.skill-book')).toHaveLength(2);
  await user.click(screen.getByRole('switch', { name: 'Use the plugin "viet-bai"' }));
  expect(await screen.findByText(/0 of 2 skills on/)).toBeTruthy();
  await user.click(await button('Remove the plugin "viet-bai"'));
  await user.click(await button('Remove plugin'));
  expect(await screen.findByText(/No plugins yet/)).toBeTruthy();
});

test('đọc thư mục plugin: không có file khai báo, và các thư mục không dùng được', async () => {
  const bare = await readPluginFolder(folderOf({ 'Gói của tôi/SKILL.md': 'Chỉ có chữ' }));
  expect(bare.plugin).toEqual({
    name: 'G-i-c-a-t-i',
    version: null,
    description: '',
    skills: [{ name: 'Gói của tôi', description: 'Gói của tôi', content: 'Chỉ có chữ' }],
  });
  await expect(readPluginFolder(folderOf({ 'a/x.txt': '' }))).rejects.toThrow('No usable skills');
  const messy = await readPluginFolder(
    folderOf({
      'a/skills/mine/SKILL.md': skillText('mine'),
      'a/skills/khac/SKILL.md': skillText('MINE'),
      'a/node_modules/z/.claude-plugin/plugin.json': '{"name":"la"}',
      'a/node_modules/z/skills/x/SKILL.md': skillText('x'),
    }),
  );
  expect(messy).toMatchObject({
    plugin: { name: 'a', skills: [{ name: 'mine' }] },
    skipped: ['MINE (same name as another)'],
  });
  const partial = { ...PLUGIN_FOLDER, 'ngoai/skills/khac/SKILL.md': skillText('khac') };
  const inner = Object.fromEntries(
    Object.entries(partial).map(([path, text]) => [`cho/${path}`, text]),
  );
  expect((await readPluginFolder(folderOf(inner))).outside).toBe(1);
  const full = Object.fromEntries(
    Array.from({ length: 61 }, (_, index) => [
      `a/skills/k${index}/SKILL.md`,
      skillText(`k${index}`),
    ]),
  );
  await expect(readPluginFolder(folderOf(full))).rejects.toThrow('61 skills');
  const many = {
    'cho/a/.claude-plugin/plugin.json': '{}',
    'cho/b/.claude-plugin/plugin.json': '{}',
  };
  await expect(readPluginFolder(folderOf(many))).rejects.toThrow('a, b');
  const broken = { 'a/.claude-plugin/plugin.json': '{', 'a/SKILL.md': 'x' };
  await expect(readPluginFolder(folderOf(broken))).rejects.toThrow("can't be read");
});
