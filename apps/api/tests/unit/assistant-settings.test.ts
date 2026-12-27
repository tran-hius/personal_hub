import {
  assistantSettingsSchema,
  dataOf,
  MAX_SKILLS,
  type AssistantSettings,
} from '@personal-hub/shared';
import type { Response } from 'supertest';
import { describe, expect, test, vi } from 'vitest';
import { SecretBox } from '../../src/utils/secret-box.ts';
import { createAdminClient, errorOf } from '../support/admin-client.ts';
import { GOOD_KEY } from '../support/fake-assistant.ts';
import { createTestApp } from '../support/test-app.ts';

const PATH = '/assistant/settings';
const GEMINI = `${PATH}/accounts/gemini`;
const CLAUDE = `${PATH}/accounts/claude`;
const SKILL = { name: 'Giọng văn', description: 'Khi viết bài', content: '# Viết ngắn' };
const settingsOf = ({ body }: Response): AssistantSettings =>
  dataOf(assistantSettingsSchema).parse(body).data;

async function setup() {
  const context = createTestApp();
  const { call } = await createAdminClient(context);
  return { ...context, call };
}

describe('khóa', () => {
  test('thử với dịch vụ rồi mới lưu, lưu dạng mã hóa, không bao giờ trả lại hay ghi log', async () => {
    const { call, repositories, provider, services, logs } = await setup();
    const response = await call('put', `${GEMINI}/key`, { apiKey: ` ${GOOD_KEY} ` }).expect(200);
    expect(settingsOf(response).accounts.gemini).toMatchObject({
      keySource: 'saved',
      keyHint: '7890',
    });
    const stored = JSON.stringify(repositories.assistantConfig.config);
    for (const text of [stored, response.text, logs.text()]) expect(text).not.toContain(GOOD_KEY);
    await services.assistantKey.openModel();
    expect(provider.opened).toEqual([{ apiKey: GOOD_KEY, model: 'model-trong-env' }]);
  });

  test('khóa sai hoặc dịch vụ không trả lời thì khóa cũ còn nguyên', async () => {
    const { call, provider } = await setup();
    await call('put', `${GEMINI}/key`, { apiKey: GOOD_KEY }).expect(200);
    const wrong = await call('put', `${GEMINI}/key`, { apiKey: 'x'.repeat(30) }).expect(422);
    expect(errorOf(wrong).code).toBe('ASSISTANT_KEY_REJECTED');
    provider.isDown = true;
    await call('put', `${GEMINI}/key`, { apiKey: GOOD_KEY }).expect(502);
    expect(settingsOf(await call('get', PATH)).accounts.gemini.keyHint).toBe('7890');
  });

  test('xóa khóa thì trợ lý trở về chưa cài', async () => {
    const { call } = await setup();
    await call('put', `${GEMINI}/key`, { apiKey: GOOD_KEY });
    expect(settingsOf(await call('delete', `${GEMINI}/key`)).accounts.gemini.keySource).toBeNull();
    expect((await call('get', `${GEMINI}/models`).expect(503)).status).toBe(503);
  });

  test('chỉ mở được bằng đúng khóa trong .env, và dữ liệu bị sửa thì không mở', () => {
    const box = new SecretBox('a'.repeat(43), 'thử');
    const sealed = box.seal('bí mật');
    expect(box.open(sealed)).toBe('bí mật');
    expect(box.seal('bí mật')).not.toBe(sealed);
    expect(new SecretBox('b'.repeat(43), 'thử').open(sealed)).toBeNull();
    expect(new SecretBox('a'.repeat(43), 'việc khác').open(sealed)).toBeNull();
    expect(box.open(`A${sealed.slice(1)}`)).toBeNull();
    expect(box.open('hỏng')).toBeNull();
  });
});

test('chọn model thì lần sau dùng model đó', async () => {
  const { call, provider, services } = await setup();
  await call('put', `${GEMINI}/key`, { apiKey: GOOD_KEY });
  expect((await call('get', `${GEMINI}/models`).expect(200)).body).toEqual({
    data: [{ id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash', efforts: ['low', 'high'] }],
  });
  const chosen = await call('put', `${GEMINI}/model`, { model: 'gemini-3.8-flash' }).expect(200);
  expect(settingsOf(chosen).accounts.gemini.model).toBe('gemini-3.8-flash');
  await services.assistantKey.openModel();
  expect(provider.opened.at(-1)?.model).toBe('gemini-3.8-flash');
  await call('put', `${GEMINI}/model`, { model: '../khac' }).expect(400);
});

describe('hai dịch vụ', () => {
  test('mỗi bên giữ khóa và model riêng, và chỉ bên đang chọn được dùng', async () => {
    const { call, provider, claudeProvider, services } = await setup();
    await call('put', `${CLAUDE}/key`, { apiKey: GOOD_KEY }).expect(200);
    const saved = await call('put', `${GEMINI}/key`, { apiKey: GOOD_KEY }).expect(200);
    expect(settingsOf(saved).service).toBe('gemini');
    await call('put', `${CLAUDE}/model`, { model: 'claude-sonnet-5-6' }).expect(200);
    await services.assistantKey.openModel();
    expect([provider.opened.length, claudeProvider.opened.length]).toEqual([1, 0]);

    const chosen = await call('put', `${PATH}/service`, { service: 'claude' }).expect(200);
    expect(settingsOf(chosen)).toMatchObject({
      service: 'claude',
      accounts: { gemini: { model: 'model-trong-env' }, claude: { model: 'claude-sonnet-5-6' } },
    });
    await services.assistantKey.openModel();
    expect(claudeProvider.opened).toEqual([{ apiKey: GOOD_KEY, model: 'claude-sonnet-5-6' }]);

    const removed = settingsOf(await call('delete', `${CLAUDE}/key`).expect(200));
    expect([removed.accounts.claude.keySource, removed.accounts.gemini.keySource]).toEqual([
      null,
      'saved',
    ]);
    expect(await services.assistantKey.openModel()).toBeNull();
  });

  test('khóa dán nhầm dịch vụ thì bị chặn, không gửi đi thử', async () => {
    const { call, provider, claudeProvider } = await setup();
    const asked = [vi.spyOn(provider, 'listModels'), vi.spyOn(claudeProvider, 'listModels')];
    const wrong = await call('put', `${GEMINI}/key`, { apiKey: `sk-ant-${'x'.repeat(30)}` });
    expect(errorOf(wrong).code).toBe('ASSISTANT_KEY_MISPLACED');
    await call('put', `${CLAUDE}/key`, { apiKey: `AIza${'x'.repeat(30)}` }).expect(422);
    for (const listModels of asked) expect(listModels).not.toHaveBeenCalled();
  });

  test('không nhận dịch vụ lạ', async () => {
    const { call } = await setup();
    await call('put', `${PATH}/service`, { service: 'khac' }).expect(400);
    await call('put', `${PATH}/accounts/khac/key`, { apiKey: GOOD_KEY }).expect(404);
  });
});

describe('kỹ năng', () => {
  test('thêm, sửa, tắt, xóa', async () => {
    const { call } = await setup();
    const [skill] = settingsOf(await call('post', `${PATH}/skills`, SKILL).expect(201)).skills;
    expect(skill).toMatchObject({ ...SKILL, isEnabled: true });
    const path = `${PATH}/skills/${skill?.id}`;
    const off = settingsOf(await call('patch', path, { isEnabled: false }).expect(200));
    expect(off.skills).toMatchObject([{ ...SKILL, isEnabled: false }]);
    expect(settingsOf(await call('delete', path).expect(200)).skills).toEqual([]);
    await call('delete', path).expect(404);
    await call('patch', path, { name: 'x' }).expect(404);
  });

  test('không trùng tên, không quá số cho phép', async () => {
    const { call } = await setup();
    await call('post', `${PATH}/skills`, SKILL);
    const again = { ...SKILL, name: 'GIỌNG VĂN' };
    expect(errorOf(await call('post', `${PATH}/skills`, again).expect(409)).code).toBe(
      'SKILL_NAME_TAKEN',
    );
    for (let index = 1; index < MAX_SKILLS; index++)
      await call('post', `${PATH}/skills`, { ...SKILL, name: `k${index}` }).expect(201);
    expect(
      errorOf(await call('post', `${PATH}/skills`, { ...SKILL, name: 'dư' }).expect(409)).code,
    ).toBe('SKILL_LIMIT_REACHED');
  });
});

describe('plugin', () => {
  const FILES = [
    { name: 'dan-y', description: 'Khi lập dàn ý', content: '$name là chữ thường' },
    { name: 'giong-van', description: 'Khi viết', content: 'Viết ngắn' },
  ];
  const PLUGIN = { name: 'viet-bai', version: '1.0.0', description: 'Gói viết', skills: FILES };

  test('thêm, thấy từng kỹ năng bên trong, tắt cả gói, rồi gỡ sạch', async () => {
    const { call, services } = await setup();
    await call('post', `${PATH}/skills`, SKILL).expect(201);
    const added = settingsOf(await call('put', `${PATH}/plugins`, PLUGIN).expect(200));
    expect(added.plugins).toMatchObject([
      { name: 'viet-bai', version: '1.0.0', description: 'Gói viết' },
    ]);
    expect(added.skills.map(({ name, plugin }) => [name, plugin])).toEqual([
      [SKILL.name, null],
      ['viet-bai:dan-y', 'viet-bai'],
      ['viet-bai:giong-van', 'viet-bai'],
    ]);
    await call('patch', `${PATH}/plugins/viet-bai`, { isEnabled: false }).expect(200);
    expect((await services.skills.listEnabled()).map(({ name }) => name)).toEqual([SKILL.name]);
    const removed = settingsOf(await call('delete', `${PATH}/plugins/viet-bai`).expect(200));
    expect([removed.plugins, removed.skills.length]).toEqual([[], 1]);
    await call('delete', `${PATH}/plugins/viet-bai`).expect(404);
    await call('patch', `${PATH}/plugins/viet-bai`, { isEnabled: true }).expect(404);
  });

  test('thêm lại là cập nhật: thay nội dung, bỏ kỹ năng không còn, giữ kỹ năng đang tắt', async () => {
    const { call } = await setup();
    const first = settingsOf(await call('put', `${PATH}/plugins`, PLUGIN));
    await call('patch', `${PATH}/skills/${first.skills[1]?.id}`, { isEnabled: false });
    const skills = [
      { ...FILES[1], content: 'Bản mới' },
      { name: 'moi', description: 'x', content: 'y' },
    ];
    const next = settingsOf(
      await call('put', `${PATH}/plugins`, { ...PLUGIN, version: null, skills }).expect(200),
    );
    expect(next.plugins).toMatchObject([{ name: 'viet-bai', version: null }]);
    expect(next.skills).toMatchObject([
      { id: first.skills[1]?.id, content: 'Bản mới', isEnabled: false },
      { name: 'viet-bai:moi', isEnabled: true },
    ]);
  });

  test('cập nhật một plugin đang tắt thì cả gói vẫn tắt', async () => {
    const { call } = await setup();
    await call('put', `${PATH}/plugins`, { ...PLUGIN, skills: FILES.slice(0, 1) });
    await call('patch', `${PATH}/plugins/viet-bai`, { isEnabled: false });
    const { skills } = settingsOf(await call('put', `${PATH}/plugins`, PLUGIN).expect(200));
    expect(skills.map(({ isEnabled }) => isEnabled)).toEqual([false, false]);
  });

  test('không nhận gói rỗng, trùng tên bên trong, tên lạ, hay quá số cho phép', async () => {
    const { call } = await setup();
    const install = (change: object) => call('put', `${PATH}/plugins`, { ...PLUGIN, ...change });
    await install({ skills: [] }).expect(400);
    await install({ name: '../x' }).expect(400);
    await install({ skills: [FILES[0], FILES[0]] }).expect(409);
    await call('post', `${PATH}/skills`, SKILL);
    const many = Array.from({ length: MAX_SKILLS }, (_, index) => ({
      ...FILES[0],
      name: `k${index}`,
    }));
    expect(errorOf(await install({ skills: many }).expect(409)).code).toBe('SKILL_LIMIT_REACHED');
  });
});
