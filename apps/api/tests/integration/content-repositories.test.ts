import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import {
  ADDED_FIELDS,
  DEFAULT_WELCOME,
  RETIRED_WELCOME,
} from '../../src/entities/site-settings.ts';
import { ensureIndexes } from '../../src/repositories/indexes.ts';
import { createMongoRepositories } from '../../src/repositories/mongo-repositories.ts';
import { describeAssistantConfig } from '../contracts/assistant-config.contract.ts';
import { describeContent } from '../contracts/content.contract.ts';
import { describeInsights } from '../contracts/insights.contract.ts';
import { describeSecurity } from '../contracts/security.contract.ts';
import { clearCollections, useTestDatabase } from './test-database.ts';

const { client, db } = useTestDatabase();
const repositories = createMongoRepositories(client, db);

beforeAll(() => ensureIndexes(db));

describe('nội dung', () => {
  describeContent(
    () => repositories,
    () => clearCollections(db),
  );
});
test('thiết lập tạo từ bản cũ nhận các trường mới, phần đã viết giữ nguyên', async () => {
  await clearCollections(db);
  const old = { _id: 'site', aboutContent: 'Đã viết', aboutMediaIds: [], slogan: 'Tự đặt' };
  await db.collection<{ _id: string }>('settings').insertOne(old);
  await repositories.settings.initialize(new Date());
  expect(await repositories.settings.find()).toEqual({
    ...ADDED_FIELDS,
    aboutContent: 'Đã viết',
    aboutMediaIds: [],
    slogan: 'Tự đặt',
  });
});
test('lời mở đầu có sẵn của bản cũ được đổi sang bản mới, câu chủ trang tự viết thì không', async () => {
  await clearCollections(db);
  const old = { _id: 'site', slogan: RETIRED_WELCOME.slogan, intro: 'Tự viết', version: 3 };
  await db.collection<{ _id: string }>('settings').insertOne(old);
  await repositories.settings.initialize(new Date());
  expect(await db.collection<{ _id: string }>('settings').findOne({})).toMatchObject({
    slogan: DEFAULT_WELCOME.slogan,
    intro: 'Tự viết',
    version: 3,
  });
});
describe('thiết lập của trợ lý', () => {
  describeAssistantConfig(
    () => repositories.assistantConfig,
    () => clearCollections(db),
  );
});
test('khóa Gemini nhập từ bản đầu vẫn dùng được, và xóa được', async () => {
  await clearCollections(db);
  await db
    .collection<{ _id: string }>('assistant_config')
    .insertOne({ _id: 'writer', sealedKey: 'kín', keyHint: 'abcd', model: 'm' } as { _id: string });
  const repository = repositories.assistantConfig;
  const read = async () => (await repository.find()).accounts.gemini;
  expect(await read()).toEqual({ sealedKey: 'kín', keyHint: 'abcd', model: 'm' });
  await repository.updateAccount('gemini', { sealedKey: null, keyHint: null });
  expect(await read()).toEqual({ sealedKey: null, keyHint: null, model: 'm' });
  expect(JSON.stringify(await db.collection('assistant_config').findOne())).not.toContain('kín');
});
describe('thông báo bảo mật', () => {
  beforeEach(() => clearCollections(db));
  describeSecurity(() => repositories);
});
describe('lịch sử, lượt xem, kho ảnh, nhật ký', () => {
  describeInsights(
    () => repositories,
    () => clearCollections(db),
  );
});
