import { beforeEach, describe, expect, test } from 'vitest';
import { createArticle, type Article } from '../../src/entities/article.ts';
import { publishArticle, trashArticle } from '../../src/entities/article-lifecycle.ts';
import type { Media } from '../../src/entities/media.ts';
import type { Series } from '../../src/entities/series.ts';
import { DEFAULT_WELCOME } from '../../src/entities/site-settings.ts';
import type { Topic } from '../../src/entities/topic.ts';
import type { Repositories } from '../../src/interfaces/repositories.ts';
import { createId } from '../../src/utils/create-id.ts';

const HOUR = 60 * 60_000;
const NOW = new Date('2026-12-27T02:00:00.000Z');
const at = (hours: number) => new Date(NOW.getTime() + hours * HOUR);
const FIRST_PAGE = { page: 1, pageSize: 20 };

type Subject = Pick<
  Repositories,
  | 'articles'
  | 'articleQueries'
  | 'ideas'
  | 'glossary'
  | 'topics'
  | 'series'
  | 'media'
  | 'settings'
  | 'transactions'
>;

const draft = (slug: string, change: Partial<Article> = {}): Article => ({
  ...createArticle(createId(NOW), 'post', NOW),
  title: slug,
  slug,
  ...change,
});
const published = (slug: string, hours: number, change: Partial<Article> = {}): Article => ({
  ...publishArticle(draft(slug), at(hours)),
  ...change,
});
const slugsOf = ({ items }: { items: { slug: string }[] }) => items.map(({ slug }) => slug);

/** Bản giả và MongoDB thật phải trả lời giống hệt nhau. `reset` xóa sạch dữ liệu trước mỗi test. */
export function describeContent(subject: () => Subject, reset: () => Promise<void>) {
  beforeEach(reset);
  const insertAll = async (...articles: Article[]) => {
    for (const article of articles) await subject().articles.insert(article);
  };

  describe('bài viết', () => {
    test('lưu và đọc lại giữ nguyên mọi trường, kể cả khi vào rồi ra khỏi thùng rác', async () => {
      const { articles, transactions } = subject();
      const reference = {
        key: 'nguon',
        type: 'web' as const,
        title: 'Nguồn',
        authors: null,
        url: 'https://vi-du.vn',
        publisher: null,
        publishedDate: '2026-12',
        accessedDate: '2026-12-27',
        note: null,
      };
      const article = published('bai', 0, {
        topicIds: [createId(NOW)],
        mediaIds: [createId(NOW)],
        coverMediaId: createId(NOW),
        references: [reference],
        pinnedAt: NOW,
      });
      await articles.insert(article);
      expect(await articles.find(article.id)).toEqual(article);

      const trashed = trashArticle(article, at(1));
      await transactions.run((tx) => articles.save(trashed, article.version, tx));
      expect(await articles.find(article.id)).toEqual(trashed);

      const back = { ...trashed, deletedAt: null, purgeAt: null, version: trashed.version + 1 };
      await transactions.run((tx) => articles.save(back, trashed.version, tx));
      expect(await articles.find(article.id)).toEqual(back);
      expect(await articles.find(createId(NOW))).toBeNull();
    });

    test('không lưu, không xóa khi phiên bản đã khác', async () => {
      const { articles, transactions } = subject();
      const article = draft('bai');
      await articles.insert(article);
      await expect(
        transactions.run((tx) => articles.save({ ...article, title: 'x' }, 7, tx)),
      ).rejects.toThrow();
      await expect(
        transactions.run((tx) => articles.delete({ ...article, version: 7 }, tx)),
      ).rejects.toThrow();
      expect(await articles.find(article.id)).toEqual(article);

      await transactions.run((tx) => articles.delete(article, tx));
      expect(await articles.find(article.id)).toBeNull();
    });

    test('trùng slug báo đúng trường bị trùng', async () => {
      const { articles, transactions } = subject();
      const other = draft('b');
      await insertAll(draft('a'), other);
      const duplicate = { name: 'DuplicateKeyError', field: 'slug' };
      await expect(articles.insert(draft('a'))).rejects.toMatchObject(duplicate);
      await expect(
        transactions.run((tx) => articles.save({ ...other, slug: 'a' }, 1, tx)),
      ).rejects.toMatchObject(duplicate);
    });

    test('tìm slug cùng gốc, bỏ qua chính bài đang sửa và slug chỉ giống phần đầu', async () => {
      const { articles, transactions } = subject();
      const self = draft('bai');
      await insertAll(self, draft('bai-2'), draft('bai-10'), draft('bai-viet'), draft('cai-bai'));
      const found = await transactions.run((tx) => articles.findSlugs('bai', self.id, tx));
      expect(found.sort()).toEqual(['bai-10', 'bai-2']);
    });

    test('gỡ chủ đề khỏi mọi bài mà không đổi phiên bản', async () => {
      const { articles, transactions } = subject();
      const [kept = '', removed = ''] = [createId(NOW), createId(NOW)];
      const article = draft('bai', { topicIds: [removed, kept] });
      await articles.insert(article);
      await transactions.run((tx) => articles.removeTopic(removed, tx));
      expect(await articles.find(article.id)).toEqual({ ...article, topicIds: [kept] });
    });
  });

  describe('danh sách bài', () => {
    test('quản trị: không có thùng rác, mới sửa trước, lọc và phân trang được', async () => {
      const { articleQueries } = subject();
      const topicId = createId(NOW);
      await insertAll(
        draft('a', { updatedAt: at(1), topicIds: [topicId] }),
        draft('b', { updatedAt: at(3), type: 'project' }),
        published('c', 2),
        trashArticle(draft('d'), at(4)),
      );
      const list = articleQueries.listActive.bind(articleQueries);
      expect(slugsOf(await list({}, FIRST_PAGE))).toEqual(['b', 'c', 'a']);
      expect(slugsOf(await list({ status: 'draft' }, FIRST_PAGE))).toEqual(['b', 'a']);
      expect(slugsOf(await list({ type: 'project' }, FIRST_PAGE))).toEqual(['b']);
      expect(slugsOf(await list({ topicId }, FIRST_PAGE))).toEqual(['a']);
      const second = await list({}, { page: 2, pageSize: 2 });
      expect([slugsOf(second), second.total]).toEqual([['a'], 3]);
    });

    test('thùng rác: chỉ bài còn hạn, sắp hết hạn trước', async () => {
      const { articleQueries } = subject();
      const [late, soon, expired] = [
        trashArticle(draft('late'), at(10)),
        trashArticle(draft('soon'), at(1)),
        trashArticle(draft('expired'), at(0)),
      ];
      await insertAll(late, soon, expired, draft('ngoai'));
      const now = at(48);
      const { items, total } = await articleQueries.listTrash(now, FIRST_PAGE);
      expect(items.map(({ slug, deletedAt, purgeAt }) => [slug, deletedAt, purgeAt])).toEqual([
        ['soon', at(1), at(49)],
        ['late', at(10), at(58)],
      ]);
      expect(total).toBe(2);
      expect(await articleQueries.listExpiredIds(now, 10)).toEqual([expired.id]);
      expect(await articleQueries.listExpiredIds(at(47), 10)).toEqual([]);
    });

    test('công khai: bài ghim trước, rồi theo từng kiểu sắp xếp', async () => {
      const { articleQueries, transactions } = subject();
      await insertAll(
        published('a', 1, { contentUpdatedAt: at(9) }),
        published('b', 2, { contentUpdatedAt: at(5) }),
        published('c', 3, { contentUpdatedAt: at(7) }),
        published('ghim-truoc', 0, { pinnedAt: at(1) }),
        published('ghim-sau', 0, { pinnedAt: at(2) }),
        draft('nhap'),
        trashArticle(published('rac', 5), at(6)),
      );
      const orders = {
        newest: ['c', 'b', 'a'],
        oldest: ['a', 'b', 'c'],
        recently_updated: ['a', 'c', 'b'],
      };
      for (const [sort, order] of Object.entries(orders)) {
        const items = await transactions.run((tx) =>
          articleQueries.listPublic(sort as keyof typeof orders, tx),
        );
        expect(slugsOf({ items })).toEqual(['ghim-sau', 'ghim-truoc', ...order]);
      }
    });

    test('đếm bài theo chủ đề và tìm ảnh đang dùng', async () => {
      const { articleQueries } = subject();
      const [t1 = '', t2 = '', m1 = '', m2 = '', m3 = ''] = Array.from({ length: 5 }, () =>
        createId(NOW),
      );
      await insertAll(
        published('a', 1, { topicIds: [t1, t2], mediaIds: [m1] }),
        draft('b', { topicIds: [t1] }),
        trashArticle(draft('c', { topicIds: [t1], mediaIds: [m1, m2] }), at(10)),
        trashArticle(draft('d', { topicIds: [t2] }), at(0)),
      );
      const existing = await articleQueries.countByTopic(at(48));
      expect([existing.get(t1), existing.get(t2)]).toEqual([3, 1]);
      expect(await articleQueries.findUsedMedia([m1, m2, m3])).toEqual(new Set([m1, m2]));
      expect(await articleQueries.findUsedMedia([])).toEqual(new Set());
    });
  });

  test('chủ đề: theo thứ tự, tên không phân biệt hoa thường nhưng phân biệt dấu', async () => {
    const { topics, transactions } = subject();
    const topic = (name: string, slug: string, position: number): Topic => ({
      id: createId(NOW),
      name,
      slug,
      position,
      createdAt: NOW,
      updatedAt: NOW,
    });
    const insert = (value: Topic) => transactions.run((tx) => topics.insert(value, tx));
    const [second, first] = [topic('Học máy', 'hoc-may', 1), topic('Ảnh', 'anh', 0)];
    await insert(second);
    await insert(first);
    await insert(topic('Anh', 'anh-2', 2));
    expect((await topics.list()).map(({ name }) => name)).toEqual(['Ảnh', 'Học máy', 'Anh']);

    await expect(insert(topic('HỌC MÁY', 'khac', 3))).rejects.toMatchObject({ field: 'name' });
    await expect(insert(topic('Khác', 'anh', 3))).rejects.toMatchObject({ field: 'slug' });
    await expect(
      transactions.run((tx) => topics.save({ ...second, name: 'ảnh' }, tx)),
    ).rejects.toMatchObject({ field: 'name' });

    const renamed = { ...second, name: 'HỌC MÁY', updatedAt: at(1) };
    await transactions.run((tx) => topics.save(renamed, tx));
    await transactions.run((tx) => topics.delete(first.id, tx));
    expect((await topics.list())[0]).toEqual(renamed);
  });

  test('chuỗi bài: mới tạo trước, giữ thứ tự bài, gỡ được một bài khỏi chuỗi', async () => {
    const { series, transactions } = subject();
    const [a, b, c] = [createId(NOW), createId(NOW), createId(NOW)];
    const of = (slug: string, hours: number, articleIds: string[]): Series => ({
      id: createId(NOW),
      name: slug,
      slug,
      description: '',
      articleIds,
      version: 1,
      createdAt: at(hours),
      updatedAt: at(hours),
    });
    const insert = (value: Series) => transactions.run((tx) => series.insert(value, tx));
    const [older, newer] = [of('cu', 0, [c, a, b]), of('moi', 1, [])];
    await insert(older);
    await insert(newer);
    expect(await series.list()).toEqual([newer, older]);
    await expect(insert(of('CU', 2, []))).rejects.toMatchObject({ field: 'name' });
    await expect(insert({ ...of('khac', 2, []), slug: 'cu' })).rejects.toMatchObject({
      field: 'slug',
    });

    await transactions.run((tx) => series.removeArticle(a, tx));
    const smaller = { ...older, articleIds: [c, b], version: 2 };
    expect(await series.list()).toEqual([newer, smaller]);
    const renamed = { ...smaller, name: 'Tên mới', articleIds: [b, c], version: 3 };
    await transactions.run((tx) => series.save(renamed, tx));
    await transactions.run((tx) => series.delete(newer.id, tx));
    expect(await series.list()).toEqual([renamed]);
  });

  test('thông tin chính của nhiều bài, bỏ qua mã không còn', async () => {
    const { articles } = subject();
    const [a, b] = [draft('a'), published('b', 1)];
    await insertAll(a, b, draft('c'));
    const headers = await articles.findHeaders([b.id, createId(NOW), a.id]);
    expect(headers.map(({ slug }) => slug).sort()).toEqual(['a', 'b']);
    expect(headers[0]).not.toHaveProperty('content');
    expect(headers[0]).toHaveProperty('deletedAt', null);
  });

  test('ảnh: từ lúc cấp chữ ký tới lúc bị dọn', async () => {
    const { media, transactions } = subject();
    const pending = (hours: number): Media => {
      const id = createId(NOW);
      return {
        id,
        publicId: `thu/${id}`,
        url: null,
        alt: 'mô tả',
        width: null,
        height: null,
        state: 'pending',
        lastLinkedAt: at(hours),
        createdAt: at(hours),
      };
    };
    const [a, b] = [pending(0), pending(5)];
    await media.insert(a);
    await media.insert(b);
    const file = { url: 'https://a.vn/1.png', width: 3, height: 2 };
    await media.activate(a.id, file, at(1));
    const active = { ...a, ...file, state: 'active', lastLinkedAt: at(1) };
    expect(await media.findMany([a.id, createId(NOW), a.id])).toEqual([active]);
    expect(await media.findMany([])).toEqual([]);

    const stale = (pendingHours: number, linkedHours: number) =>
      transactions.run((tx) =>
        media.listStaleIds({ pendingBefore: at(pendingHours), linkedBefore: at(linkedHours) }, tx),
      );
    expect(await stale(4, 1)).toEqual([]);
    expect(await stale(6, 1)).toEqual([b.id]);
    expect(await stale(4, 2)).toEqual([a.id]);
    await transactions.run((tx) => media.touch([a.id], at(8), tx));
    expect(await stale(4, 2)).toEqual([]);

    await transactions.run((tx) => media.markDeleting([a.id], tx));
    await media.activate(a.id, file, at(9)); // Ảnh đang chờ xóa không sống lại được.
    expect(await media.listDeleting(10)).toEqual([
      { ...active, state: 'deleting', lastLinkedAt: at(8) },
    ]);
    await media.delete(a.id);
    expect(await media.findMany([a.id])).toEqual([]);
  });

  test('thiết lập: khởi tạo một lần, tăng phiên bản thì quên lần yêu cầu cũ', async () => {
    const { settings, transactions } = subject();
    await expect(settings.find()).rejects.toThrow();
    await settings.initialize(NOW);
    const initial = await settings.find();
    expect(initial).toEqual({
      defaultSort: 'newest',
      aboutContent: '',
      aboutMediaIds: [],
      ...DEFAULT_WELCOME,
      nowLearning: '',
      nowLearningAt: null,
      version: 1,
      contentVersion: 0,
      buildRequestedAt: null,
      buildError: null,
      updatedAt: NOW,
    });

    const edit = { aboutContent: 'Mình là Hiếu', slogan: '', aboutMediaIds: [createId(NOW)] };
    await transactions.run((tx) => settings.update(edit, at(1), tx));
    await settings.initialize(at(9));
    expect(await settings.find()).toEqual({ ...initial, ...edit, version: 2, updatedAt: at(1) });

    await settings.recordBuildRequest({ buildRequestedAt: at(2), buildError: 'lỗi' });
    expect(await settings.find()).toMatchObject({ buildRequestedAt: at(2), buildError: 'lỗi' });
    await transactions.run((tx) => settings.bumpContentVersion(tx));
    expect(await settings.find()).toMatchObject({
      contentVersion: 1,
      buildRequestedAt: null,
      buildError: null,
    });
  });

  test('ý tưởng: mới nhất trước, xóa báo có hay không, hủy transaction thì ý trở lại', async () => {
    const { ideas, transactions } = subject();
    const make = (text: string, hours: number) => ({
      id: createId(at(hours)),
      text,
      createdAt: at(hours),
    });
    const [old, fresh] = [make('cũ', 0), make('mới', 1)];
    await ideas.insert(old);
    await ideas.insert(fresh);
    expect(await ideas.list()).toEqual([fresh, old]);
    expect(await ideas.find(old.id)).toEqual(old);
    expect(await ideas.count()).toBe(2);
    const cancelled = transactions.run(async (tx) => {
      await ideas.delete(old.id, tx);
      throw new Error('hủy');
    });
    await expect(cancelled).rejects.toThrow('hủy');
    expect(await ideas.count()).toBe(2);
    expect(await ideas.delete(old.id)).toBe(true);
    expect(await ideas.delete(old.id)).toBe(false);
    expect(await ideas.find(old.id)).toBeNull();
  });

  test('từ điển: theo thứ tự tạo, sửa đè lên mục cũ, hủy transaction thì mục trở lại', async () => {
    const { glossary, transactions } = subject();
    const make = (term: string, hours: number) => ({
      id: createId(at(hours)),
      term,
      aliases: ['cách khác'],
      definition: 'Giải thích',
      createdAt: at(hours),
      updatedAt: at(hours),
    });
    const [first, second] = [make('RAG', 0), make('LLM', 1)];
    await transactions.run(async (tx) => {
      await glossary.insert(second, tx);
      await glossary.insert(first, tx);
      await glossary.save({ ...first, definition: 'Mới' }, tx);
    });
    expect(await glossary.list()).toEqual([{ ...first, definition: 'Mới' }, second]);
    const cancelled = transactions.run(async (tx) => {
      await glossary.delete(first.id, tx);
      expect(await glossary.list(tx)).toEqual([second]);
      throw new Error('hủy');
    });
    await expect(cancelled).rejects.toThrow('hủy');
    expect(await glossary.list()).toHaveLength(2);
  });

  test('transaction bị hủy thì không phần nào được giữ lại', async () => {
    const { articles, topics, settings, transactions } = subject();
    await settings.initialize(NOW);
    const article = draft('bai');
    await articles.insert(article);
    const topic = {
      id: createId(NOW),
      name: 'x',
      slug: 'x',
      position: 0,
      createdAt: NOW,
      updatedAt: NOW,
    };
    await expect(
      transactions.run(async (tx) => {
        await articles.save({ ...article, title: 'mới', version: 2 }, 1, tx);
        await topics.insert(topic, tx);
        await settings.bumpContentVersion(tx);
        throw new Error('hủy');
      }),
    ).rejects.toThrow('hủy');
    expect(await articles.find(article.id)).toEqual(article);
    expect(await topics.list()).toEqual([]);
    expect((await settings.find()).contentVersion).toBe(0);
  });
}
