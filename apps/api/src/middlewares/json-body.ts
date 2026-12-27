import { json, type RequestHandler } from 'express';

const MAX_BODY_SIZE = '1mb';

export const jsonBody = (): RequestHandler => json({ limit: MAX_BODY_SIZE });
