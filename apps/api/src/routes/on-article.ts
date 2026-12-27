import { versionSchema } from '@personal-hub/shared';
import type { RequestHandler, Response } from 'express';
import { withInput } from '../middlewares/with-input.ts';
import { idParams } from '../validates/params.ts';

type ArticleAction = (ref: { id: string; version: number }, res: Response) => Promise<void>;

/** Mọi hành động trên một bài đều gửi phiên bản đang thấy, để không ghi đè lặng lẽ. */
export const onArticle = (action: ArticleAction): RequestHandler[] =>
  withInput({ params: idParams, body: versionSchema }, ({ params, body }, _req, res) =>
    action({ ...params, ...body }, res),
  );
