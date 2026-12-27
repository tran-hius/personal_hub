import { dataOf, statsSchema, type AdminArticle } from '@personal-hub/shared';
import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { createAdminClient, type AdminClient } from '../support/admin-client.ts';
import { PASSWORD, USERNAME, createTestApp } from '../support/test-app.ts';
import { vietnamDay } from '../../src/utils/day.ts';
import { FixedWindowCounter } from '../../src/utils/fixed-window-counter.ts';

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0) Chrome/150.0.0.0 Safari/537.36';
let context: ReturnType<typeof createTestApp>;
let admin: AdminClient;
let article: AdminArticle;

beforeEach(async () => {
  context = createTestApp({ trustProxyHops: 1 });
  admin = await createAdminClient(context);
  article = await admin.published('Bài hay');
});

type View = { slug?: string; referrer?: unknown; ip?: string; userAgent?: string };
const view = ({
  slug = article.slug,
  referrer = null,
  ip = '1.1.1.1',
  userAgent = BROWSER,
}: View = {}) =>
  request(context.app)
    .post(`/api/public/articles/${slug}/views`)
    .set({ 'X-Forwarded-For': ip, 'User-Agent': userAgent })
    .send({ referrer });
const stats = async (days = 7) => {
  await admin.renewToken();
  const response = await admin.call('get', `/stats?days=${days}`).expect(200);
  return dataOf(statsSchema).parse(response.body).data;
};

test('đếm theo ngày Việt Nam, đủ mọi ngày kể cả ngày trống, và so với khoảng trước', async () => {
  await view().expect(204);
  await view({ referrer: 'google.com' }).expect(204);
  context.advance(16 * HOUR); // 18 giờ UTC, ở Việt Nam đã sang ngày 28.
  await view({ referrer: 'google.com', ip: '2.2.2.2' }).expect(204);

  const now = await stats();
  expect(now.daily).toHaveLength(7);
  expect(now.daily.slice(-2)).toEqual([
    { day: '2026-12-27', views: 2 },
    { day: '2026-12-28', views: 1 },
  ]);
  expect(now).toMatchObject({
    total: 3,
    previousTotal: 0,
    topArticles: [{ id: article.id, title: 'Bài hay', views: 3 }],
    referrers: [{ host: 'google.com', views: 2 }],
  });

  context.advance(7 * DAY);
  expect(await stats()).toMatchObject({ total: 0, previousTotal: 3, topArticles: [] });
  expect(await stats(30)).toMatchObject({ total: 3 });
});

test('không đếm bot, bài nháp, bài lạ hay tên trang giới thiệu bịa', async () => {
  await view({ userAgent: 'Googlebot/2.1' }).expect(204);
  await view({ referrer: 'https://google.com/tim?q=a' }).expect(400);
  await view({ referrer: '<script>' }).expect(400);
  await view({ slug: 'khong-co' }).expect(404);
  await admin.act(article, 'unpublish');
  await view().expect(404);
  expect((await stats()).total).toBe(0);
});

test('một mạng không thổi số được, mạng khác vẫn được đếm', async () => {
  for (let index = 0; index < 30; index++) await view().expect(204);
  await view({ ip: '2.2.2.2' }).expect(204);
  expect((await stats()).total).toBe(21);
});

test('bịa nhiều tên trang giới thiệu không làm đầy database, cũng không chặn được trang thật', async () => {
  await view({ referrer: 'google.com', ip: '9.9.9.9' }).expect(204);
  for (let index = 0; index < 20; index++)
    await view({ referrer: `mot-mang-${index}.vn`, ip: '4.4.4.4' }).expect(204);
  const countReferrers = () => context.repositories.views.countReferrers(vietnamDay(context.now()));
  expect(await countReferrers()).toBe(11);

  for (let index = 0; index < 205; index++) {
    if (index % 100 === 0) context.advance(60_000);
    await view({ referrer: `trang-${index}.vn`, ip: `3.3.${index}.1` }).expect(204);
  }
  expect(await countReferrers()).toBe(200);
  await view({ referrer: 'google.com', ip: '8.8.8.8' }).expect(204);
  const { total, referrers } = await stats();
  expect(total).toBe(227);
  expect(referrers[0]).toEqual({ host: 'google.com', views: 2 });
});

test('bộ đếm đầy thì khóa mới bị từ chối, khóa cũ vẫn đếm tiếp, sang khoảng mới thì trống lại', () => {
  const counter = new FixedWindowCounter(1000, 2);
  const hit = (key: string, time: number) => counter.hit(key, new Date(time)).count;
  expect([hit('a', 0), hit('b', 0), hit('c', 0), hit('a', 0)]).toEqual([1, 1, Infinity, 2]);
  expect(hit('c', 1000)).toBe(1);
});

test('xóa hẳn bài thì lượt xem của bài cũng mất', async () => {
  await context.services.accounts.create({ username: USERNAME, password: PASSWORD });
  await view().expect(204);
  await admin.purge(await admin.trash(article), PASSWORD).expect(204);
  expect(await stats()).toMatchObject({ total: 0, topArticles: [] });
});

test('chỉ nhận 7, 30 hoặc 90 ngày', async () => {
  await admin.call('get', '/stats?days=365').expect(400);
});
