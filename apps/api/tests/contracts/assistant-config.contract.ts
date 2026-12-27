import { beforeEach, expect, test } from 'vitest';
import type { Skill } from '../../src/entities/assistant-config.ts';
import type { AssistantConfigRepository } from '../../src/interfaces/assistant-config-repository.ts';
import { createId } from '../../src/utils/create-id.ts';

const NOW = new Date('2026-12-27T00:00:00.000Z');
const skillOf = (name: string): Skill => ({
  id: createId(NOW),
  name,
  description: 'Mô tả',
  content: 'Nội dung',
  plugin: null,
  isEnabled: true,
  createdAt: NOW,
  updatedAt: NOW,
});

/** Thiết lập của trợ lý. Bản giả và MongoDB thật phải trả lời giống hệt nhau. */
export function describeAssistantConfig(
  subject: () => AssistantConfigRepository,
  reset: () => Promise<void>,
) {
  beforeEach(reset);

  test('chưa có gì thì trả về bản trống, và đổi trường nào chỉ trường đó đổi', async () => {
    const repository = subject();
    const empty = { sealedKey: null, keyHint: null, model: null };
    expect(await repository.find()).toEqual({
      service: null,
      accounts: { gemini: empty, claude: empty },
      plugins: [],
      skills: [],
    });
    await repository.updateAccount('claude', { sealedKey: 'kín', keyHint: 'abcd' });
    await repository.updateAccount('claude', { model: 'm' });
    await repository.updateAccount('gemini', { model: 'g' });
    await repository.chooseService('claude');
    const skill = skillOf('a');
    await repository.insertSkill(skill);
    expect(await repository.find()).toEqual({
      service: 'claude',
      accounts: {
        gemini: { ...empty, model: 'g' },
        claude: { sealedKey: 'kín', keyHint: 'abcd', model: 'm' },
      },
      plugins: [],
      skills: [skill],
    });
  });

  test('plugin: thay trọn gói cùng tên, bật tắt cả gói, gỡ không đụng tới kỹ năng khác', async () => {
    const repository = subject();
    const pluginOf = (name: string, version: string) => ({
      name,
      version,
      description: '$name',
      installedAt: new Date('2026-12-27T00:00:00Z'),
    });
    const inside = (plugin: string, name: string) => ({
      ...skillOf(`${plugin}:${name}`),
      plugin,
      content: '$name và $$ROOT là chữ thường',
    });
    const own = skillOf('riêng');
    const [first, second, other] = [inside('p', '1'), inside('p', '2'), inside('q', '1')];
    await repository.savePlugin(pluginOf('p', '1'), [first, second]);
    await repository.insertSkill(own);
    await repository.savePlugin(pluginOf('q', '1'), [other]);
    await repository.savePlugin(pluginOf('p', '2'), [second]);
    expect(await repository.find()).toMatchObject({
      plugins: [pluginOf('q', '1'), pluginOf('p', '2')],
      skills: [own, other, second],
    });
    expect(await repository.setPluginEnabled('p', false)).toBe(true);
    expect(await repository.setPluginEnabled('khác', false)).toBe(false);
    expect((await repository.find()).skills).toEqual([own, other, { ...second, isEnabled: false }]);
    expect(await repository.deletePlugin('q')).toBe(true);
    expect(await repository.deletePlugin('q')).toBe(false);
    expect((await repository.find()).skills.map(({ name }) => name)).toEqual(['riêng', 'p:2']);
  });

  test('kỹ năng: thêm trước mọi thiết lập khác, sửa, xóa, và báo khi không còn', async () => {
    const repository = subject();
    const [a, b] = [skillOf('a'), skillOf('b')];
    await repository.insertSkill(a);
    await repository.insertSkill(b);
    const changed = { ...a, name: 'a mới', isEnabled: false };
    expect(await repository.saveSkill(changed)).toBe(true);
    expect((await repository.find()).skills).toEqual([changed, b]);
    expect(await repository.deleteSkill(a.id)).toBe(true);
    expect(await repository.deleteSkill(a.id)).toBe(false);
    expect(await repository.saveSkill(a)).toBe(false);
    expect((await repository.find()).skills).toEqual([b]);
  });
}
