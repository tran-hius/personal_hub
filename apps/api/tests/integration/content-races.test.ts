import type { AdminArticle, UpdateArticleInput } from '@personal-hub/shared';
import { beforeAll, expect, test } from 'vitest';
import { createContainer } from '../../src/container.ts';
import { ensureIndexes } from '../../src/repositories/indexes.ts';
import { MongoDatabaseHealth } from '../../src/repositories/mongo-database-health.ts';
import { createMongoRepositories } from '../../src/repositories/mongo-repositories.ts';
import { FakeLanguageModel, FakeProvider, FakeResearch } from '../support/fake-assistant.ts';
import { FakeImageStorage, FakeSitePublisher } from '../support/fake-services.ts';
import { captureLogs } from '../support/log-capture.ts';
import { useTestDatabase } from './test-database.ts';

const ROUNDS = 10;
const PASSWORD = 'mat khau rat dai';

const { client, db } = useTestDatabase();
const repositories = createMongoRepositories(client, db);
const storage = new FakeImageStorage();
const services = createContainer({
  alerting: { sender: null, siteUrl: 'https://a.vn' },
  repositories,
  databaseHealth: new MongoDatabaseHealth(db),
  storage,
  publisher: new FakeSitePublisher(),
  clock: () => new Date(),
  accessTokenSecret: 's'.repeat(64),
  logger: captureLogs().logger,
  assistant: {
    providers: {
      gemini: new FakeProvider(new FakeLanguageModel()),
      claude: new FakeProvider(new FakeLanguageModel()),
    },
    defaults: { gemini: { apiKey: null, model: 'x' }, claude: { apiKey: null, model: 'x' } },
    news: new FakeResearch(),
    pages: new FakeResearch(),
  },
});
const { articles, creation, publishing, trash, topics, media, publicContent, settings } = services;

beforeAll(async () => {
  await ensureIndexes(db);
  await settings.initialize();
  await services.accounts.create({ username: 'hieu', password: PASSWORD });
});

const edit = ({ id, version }: AdminArticle, input: Omit<UpdateArticleInput, 'version'>) =>
  articles.update(id, { version, ...input });
const written = async (title: string, input: Omit<UpdateArticleInput, 'version'> = {}) =>
  edit(await creation.create({ type: 'post' }), {
    title,
    excerpt: 'ngắn',
    content: 'dài',
    ...input,
  });
const image = async () => {
  const { mediaId } = await media.permitUpload({ contentType: 'image/png', bytes: 1, alt: '' });
  storage.upload(mediaId);
  return media.confirm(mediaId);
};
/** Kết quả của từng việc: `ok` hoặc mã lỗi. */
const outcomes = async (...work: Promise<unknown>[]) =>
  (await Promise.allSettled(work)).map((result) =>
    result.status === 'fulfilled' ? 'ok' : (result.reason as { code?: string }).code,
  );

test('một vòng đời đầy đủ với MongoDB thật', async () => {
  const [topic, cover] = [await topics.create('Học máy'), await image()];
  const draft = await written('Vòng đời', { topicIds: [topic.id], coverMediaId: cover.id });
  const live = await publishing.pin(await publishing.publish(draft));
  expect(await publicContent.getArticle('vong-doi')).toMatchObject({
    title: 'Vòng đời',
    pinned: true,
    topics: [{ slug: 'hoc-may' }],
    cover: { url: cover.url },
  });
  const snapshot = await publicContent.getSnapshot();
  expect(snapshot).toMatchObject({ articleCount: 1, topics: [{ articleCount: 1 }] });

  const item = await trash.moveToTrash(live);
  expect((await publicContent.getSnapshot()).articleCount).toBe(0);
  const back = await trash.restore(item);
  expect(back).toMatchObject({ status: 'draft', pinned: false, content: 'dài' });
  await trash.purge(back.id, {
    version: (await trash.moveToTrash(back)).version,
    password: PASSWORD,
  });
  await expect(articles.get(back.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  expect(await repositories.media.listDeleting(10)).toMatchObject([{ id: cover.id }]);
  await topics.remove(topic.id);
});

test('nhiều cửa sổ lưu cùng lúc: chỉ một thành công', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const opened = await creation.create({ type: 'post' });
    const results = await outcomes(...['a', 'b', 'c'].map((content) => edit(opened, { content })));
    expect(results.sort()).toEqual(['VERSION_CONFLICT', 'VERSION_CONFLICT', 'ok']);
    expect((await articles.get(opened.id)).version).toBe(2);
  }
}, 60_000);

test('hai bài cùng lúc lấy cùng tiêu đề: slug không bao giờ trùng', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const drafts = [
      await creation.create({ type: 'post' }),
      await creation.create({ type: 'post' }),
    ];
    const title = `Cùng tên ${round}`;
    const results = await outcomes(...drafts.map((draft) => edit(draft, { title })));
    for (const result of results) expect(['ok', 'SLUG_TAKEN']).toContain(result);
    const [a, b] = await Promise.all(drafts.map(({ id }) => articles.get(id)));
    expect(a?.slug).not.toBe(b?.slug);
  }
}, 60_000);

test('khôi phục cùng lúc với xóa hẳn: đúng một bên thắng', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const item = await trash.moveToTrash(await written(`Tranh chấp ${round}`));
    const ref = { id: item.id, version: item.version };
    // Xóa hẳn phải so mật khẩu trước, nên lùi khôi phục lại một chút để hai bên gặp nhau.
    const restoring = new Promise((resolve) => setTimeout(resolve, 40 + round * 5)).then(() =>
      trash.restore(ref),
    );
    const purging = trash.purge(item.id, { version: item.version, password: PASSWORD });
    const [restored, purged] = await outcomes(restoring, purging);
    expect([restored, purged].filter((result) => result === 'ok')).toHaveLength(1);
    const saved = await repositories.articles.find(item.id);
    expect(saved === null).toBe(purged === 'ok');
  }
}, 60_000);

test('gắn ảnh vào bài khác cùng lúc với xóa hẳn bài cũ: không bài nào giữ ảnh đang bị xóa', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const { id: coverMediaId } = await image();
    const old = await trash.moveToTrash(await written(`Ảnh ${round}`, { coverMediaId }));
    const other = await creation.create({ type: 'post' });
    const attaching = new Promise((resolve) => setTimeout(resolve, 40 + round * 5)).then(() =>
      edit(other, { coverMediaId }),
    );
    const purging = trash.purge(old.id, { version: old.version, password: PASSWORD });
    const [attached, purged] = await outcomes(attaching, purging);
    expect(purged).toBe('ok');
    const [saved] = await repositories.media.findMany([coverMediaId]);
    expect([attached, saved?.state]).toEqual(
      attached === 'ok' ? ['ok', 'active'] : ['MEDIA_NOT_READY', 'deleting'],
    );
  }
}, 60_000);

test('xóa chủ đề cùng lúc với lưu bài: nội dung vừa lưu không mất', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const topic = await topics.create(`Chủ đề ${round}`);
    const article = await written(`Có chủ đề ${round}`, { topicIds: [topic.id] });
    const results = await outcomes(topics.remove(topic.id), edit(article, { content: 'mới' }));
    expect(results).toEqual(['ok', 'ok']);
    expect(await articles.get(article.id)).toMatchObject({ content: 'mới', topics: [] });
  }
}, 60_000);

test('thêm một bài vào hai chuỗi cùng lúc: chỉ một chuỗi có bài', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const { id } = await written(`Bài của chuỗi ${round}`);
    const pair = [
      await services.series.create(`Chuỗi ${round} a`),
      await services.series.create(`Chuỗi ${round} b`),
    ];
    const add = (series: { id: string; version: number }) =>
      services.series.update(series.id, { version: series.version, articleIds: [id] });
    const results = await outcomes(...pair.map(add));
    expect(results.sort()).toEqual(['VALIDATION_FAILED', 'ok']);
    const owners = (await services.series.list()).filter(({ articles: items }) =>
      items.some((article) => article.id === id),
    );
    expect(owners).toHaveLength(1);
  }
}, 60_000);

test('nhiều thay đổi công khai cùng lúc: số phiên bản tăng đúng bấy nhiêu', async () => {
  const drafts = [await written('P1'), await written('P2'), await written('P3')];
  const before = (await repositories.settings.find()).contentVersion;
  await Promise.all(drafts.map((draft) => publishing.publish(draft)));
  expect((await repositories.settings.find()).contentVersion).toBe(before + drafts.length);
}, 60_000);
