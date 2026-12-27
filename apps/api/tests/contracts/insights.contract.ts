import { beforeEach, expect, test } from 'vitest';
import { createArticle } from '../../src/entities/article.ts';
import { publishArticle, trashArticle } from '../../src/entities/article-lifecycle.ts';
import { createRevision } from '../../src/entities/article-revision.ts';
import type { Media } from '../../src/entities/media.ts';
import type { Repositories } from '../../src/interfaces/repositories.ts';
import { createId } from '../../src/utils/create-id.ts';

const HOUR = 60 * 60_000;
const NOW = new Date('2026-12-27T00:00:00.000Z');
const at = (hours: number) => new Date(NOW.getTime() + hours * HOUR);
const FIRST_PAGE = { page: 1, pageSize: 20 };

type Subject = Pick<
  Repositories,
  | 'articles'
  | 'articleQueries'
  | 'auditLogs'
  | 'media'
  | 'mediaQueries'
  | 'revisions'
  | 'transactions'
  | 'views'
>;

/** Lịch sử bài, lượt xem, kho ảnh và nhật ký. Bản giả và MongoDB thật phải trả lời giống hệt nhau. */
export function describeInsights(subject: () => Subject, reset: () => Promise<void>) {
  beforeEach(reset);
  const articleOf = (slug: string, mediaIds: string[] = []) => ({
    ...createArticle(createId(NOW), 'post', NOW),
    slug,
    title: slug,
    mediaIds,
  });

  test('lịch sử: lưu, đọc lại, mới trước, cắt bớt, xóa sạch', async () => {
    const { revisions, transactions } = subject();
    const [imageId, article, other] = [createId(NOW), articleOf('a'), articleOf('b')];
    const saved = [0, 1, 2].map((hour) =>
      createRevision(createId(at(hour)), { ...article, mediaIds: [imageId] }, at(hour)),
    );
    await transactions.run(async (transaction) => {
      for (const revision of saved) await revisions.insert(revision, transaction);
      await revisions.insert(createRevision(createId(NOW), other, NOW), transaction);
    });
    const [oldest, middle, newest] = saved;
    const listed = await revisions.list(article.id);
    expect(listed.map(({ id }) => id)).toEqual([newest?.id, middle?.id, oldest?.id]);
    expect(await revisions.find(article.id, oldest?.id ?? '')).toEqual(oldest);
    expect(await revisions.find(other.id, oldest?.id ?? '')).toBeNull();
    expect(await revisions.findUsedMedia([imageId, createId(NOW)])).toEqual(new Set([imageId]));

    await transactions.run(async (transaction) => {
      const dates = await revisions.listDates(article.id, transaction);
      expect(dates.map(({ createdAt }) => createdAt)).toEqual([at(2), at(1), at(0)]);
      expect(await revisions.listDates(createId(NOW), transaction)).toEqual([]);
      await revisions.deleteMany([oldest?.id ?? ''], transaction);
    });
    expect(await revisions.list(article.id)).toHaveLength(2);
    const freed = await transactions.run((transaction) =>
      revisions.deleteAll(article.id, transaction),
    );
    expect(freed).toEqual([imageId]);
    expect(await revisions.list(article.id)).toEqual([]);
    expect(await revisions.list(other.id)).toHaveLength(1);
  });

  test('lượt xem: cộng dồn theo ngày, theo bài và theo trang giới thiệu', async () => {
    const { views, transactions } = subject();
    const [first, second] = [createId(NOW), createId(at(1))];
    const [today, tomorrow] = [at(0), at(24)];
    await views.record({ articleId: first, day: today, referrer: 'a.vn' });
    await views.record({ articleId: first, day: today, referrer: null });
    await views.record({ articleId: second, day: tomorrow, referrer: 'b.vn' });
    await views.record({ articleId: second, day: tomorrow, referrer: 'a.vn' });
    await views.record({ articleId: second, day: tomorrow, referrer: 'b.vn' });

    const all = { from: today, until: at(48) };
    expect(await views.countByDay(all)).toEqual([
      { key: today, views: 2 },
      { key: tomorrow, views: 3 },
    ]);
    expect(await views.countByDay({ from: today, until: tomorrow })).toHaveLength(1);
    expect(await views.topArticles(all, 1)).toEqual([{ key: second, views: 3 }]);
    expect(await views.topReferrers(all, 5)).toEqual([
      { key: 'a.vn', views: 2 },
      { key: 'b.vn', views: 2 },
    ]);
    expect(await views.countReferrers(tomorrow)).toBe(2);
    expect(await views.hasReferrer(today, 'a.vn')).toBe(true);
    expect(await views.hasReferrer(today, 'b.vn')).toBe(false);
    await transactions.run((transaction) => views.deleteArticle(second, transaction));
    expect(await views.topArticles(all, 5)).toEqual([{ key: first, views: 2 }]);
  });

  test('kho ảnh: chỉ ảnh đã tải xong, mới trước, kèm bài đang dùng', async () => {
    const { articles, articleQueries, media, mediaQueries } = subject();
    const imageOf = (hours: number, state: Media['state']): Media => ({
      id: createId(at(hours)),
      publicId: `anh-${hours}`,
      url: 'https://a.vn/1.png',
      alt: '',
      width: 1,
      height: 1,
      state,
      lastLinkedAt: NOW,
      createdAt: at(hours),
    });
    const [older, newer] = [imageOf(0, 'active'), imageOf(1, 'active')];
    for (const image of [older, newer, imageOf(2, 'pending'), imageOf(3, 'deleting')])
      await media.insert(image);
    const page = await mediaQueries.listActive(FIRST_PAGE);
    expect(page).toEqual({ items: [newer, older], total: 2 });

    const trashed = trashArticle(articleOf('da-xoa', [older.id]), NOW);
    await articles.insert(trashed);
    await articles.insert(articleOf('khong-anh'));
    expect(await articleQueries.listMediaUsers([older.id, newer.id])).toEqual([
      { id: trashed.id, title: 'da-xoa', mediaIds: [older.id], deletedAt: NOW },
    ]);
  });

  test('chỉ tìm được mã của bài công khai', async () => {
    const { articles, articleQueries } = subject();
    const shown = publishArticle(articleOf('cong-khai'), NOW);
    await articles.insert(shown);
    await articles.insert(articleOf('nhap'));
    await articles.insert(trashArticle(publishArticle(articleOf('trong-thung'), NOW), NOW));
    expect(await articleQueries.findPublicId('cong-khai')).toBe(shown.id);
    expect(await articleQueries.findPublicId('nhap')).toBeNull();
    expect(await articleQueries.findPublicId('trong-thung')).toBeNull();
  });

  test('nhật ký: mới nhất trước, giữ đúng bài liên quan', async () => {
    const { auditLogs } = subject();
    const target = { id: createId(NOW), title: 'Bài' };
    const event = { actor: 'owner', result: 'success' } as const;
    await auditLogs.insert({ ...event, action: 'login', target: null, at: at(0) });
    await auditLogs.insert({ ...event, action: 'article_publish', target, at: at(1) });
    const { items, total } = await auditLogs.list({ page: 1, pageSize: 1 });
    expect(total).toBe(2);
    expect(items).toEqual([
      { ...event, action: 'article_publish', target, at: at(1), id: items[0]?.id },
    ]);
  });
}
