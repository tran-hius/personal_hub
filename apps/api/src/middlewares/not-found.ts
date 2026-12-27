import type { RequestHandler } from 'express';
import { AppError } from '../utils/app-error.ts';

export const notFound: RequestHandler = () => {
  throw new AppError('NOT_FOUND');
};
