import {
  adminArticleSchema,
  adminSeriesSchema,
  adminTopicSchema,
  dataOf,
  errorResponseSchema,
  mediaSchema,
  settingsSchema,
  trashItemSchema,
  uploadTicketSchema,
  type AdminArticle,
  type AdminSeries,
  type AdminTopic,
  type ArticleType,
  type ErrorResponse,
  type Media,
  type TrashItem,
  type UpdateArticleInput,
  type UpdateSeriesInput,
  type UpdateSettingsInput,
} from '@personal-hub/shared';
import request, { type Response } from 'supertest';
import type { createTestApp } from './test-app.ts';

type Method = 'get' | 'post' | 'patch' | 'put' | 'delete';
type Action = 'publish' | 'unpublish' | 'pin' | 'unpin' | 'mark-ready' | 'unmark-ready';

export const errorOf = (response: Response): ErrorResponse['error'] =>
  (errorResponseSchema.parse(response.body) as ErrorResponse).error;

/** Gọi API như trang quản trị đã đăng nhập. Mọi response được kiểm tra bằng đúng schema của hợp đồng. */
export async function createAdminClient(context: ReturnType<typeof createTestApp>) {
  const { app, services, storage } = context;
  let token = await services.accessTokens.issue();

  const call = (method: Method, path: string, body?: object) => {
    const pending = request(app)[method](`/api/admin${path}`).auth(token, { type: 'bearer' });
    return body ? pending.send(body) : pending;
  };
  const article = async (path: string, body: object): Promise<AdminArticle> =>
    dataOf(adminArticleSchema).parse((await call('post', path, body)).body).data;

  const client = {
    call,
    /** Access token chỉ sống 15 phút, nên phải lấy lại sau khi cho đồng hồ chạy tới. */
    renewToken: async () => {
      token = await services.accessTokens.issue();
    },
    create: (type: ArticleType = 'post') => article('/articles', { type }),
    get: async (id: string): Promise<AdminArticle> =>
      dataOf(adminArticleSchema).parse((await call('get', `/articles/${id}`).expect(200)).body)
        .data,
    save: ({ id, version }: AdminArticle, input: Omit<UpdateArticleInput, 'version'>) =>
      call('patch', `/articles/${id}`, { version, ...input }),
    edit: async (target: AdminArticle, input: Omit<UpdateArticleInput, 'version'>) => {
      const response = await client.save(target, input).expect(200);
      return dataOf(adminArticleSchema).parse(response.body).data;
    },
    act: ({ id, version }: AdminArticle, action: Action) =>
      article(`/articles/${id}/${action}`, { version }),
    /** Bài đủ điều kiện và đã đăng. */
    published: async (title: string, input: Omit<UpdateArticleInput, 'version'> = {}) => {
      const draft = await client.edit(await client.create(), {
        title,
        excerpt: 'Mô tả ngắn',
        content: 'Nội dung',
        ...input,
      });
      return client.act(draft, 'publish');
    },
    trash: async ({ id, version }: AdminArticle): Promise<TrashItem> => {
      const response = await call('post', `/articles/${id}/trash`, { version }).expect(200);
      return dataOf(trashItemSchema).parse(response.body).data;
    },
    restore: ({ id, version }: TrashItem) => call('post', `/trash/${id}/restore`, { version }),
    purge: ({ id, version }: Pick<TrashItem, 'id' | 'version'>, password: string) =>
      call('post', `/trash/${id}/purge`, { version, password }),
    settings: async (input: Omit<UpdateSettingsInput, 'version'>) => {
      const { version } = dataOf(settingsSchema).parse((await call('get', '/settings')).body).data;
      const response = await call('patch', '/settings', { version, ...input }).expect(200);
      return dataOf(settingsSchema).parse(response.body).data;
    },
    topic: async (name: string): Promise<AdminTopic> =>
      dataOf(adminTopicSchema).parse((await call('post', '/topics', { name }).expect(201)).body)
        .data,
    series: async (name: string, input: Omit<UpdateSeriesInput, 'version'> = {}) => {
      const parse = ({ body }: Response): AdminSeries => dataOf(adminSeriesSchema).parse(body).data;
      const { id, version } = parse(await call('post', '/series', { name }).expect(201));
      return parse(await call('patch', `/series/${id}`, { version, ...input }).expect(200));
    },
    ticket: async (alt = 'mô tả ảnh') => {
      const input = { contentType: 'image/png', bytes: 1000, alt };
      const response = await call('post', '/media/signature', input).expect(201);
      return dataOf(uploadTicketSchema).parse(response.body).data;
    },
    /** Ảnh đã tải lên và xác nhận xong. */
    image: async (): Promise<Media> => {
      const { mediaId } = await client.ticket();
      storage.upload(mediaId);
      const response = await call('post', `/media/${mediaId}/confirm`).expect(200);
      return dataOf(mediaSchema).parse(response.body).data;
    },
  };
  return client;
}

export type AdminClient = Awaited<ReturnType<typeof createAdminClient>>;
