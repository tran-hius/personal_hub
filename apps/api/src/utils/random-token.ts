import { createHash, randomBytes } from 'node:crypto';

const TOKEN_BYTES = 32;

export const createToken = () => randomBytes(TOKEN_BYTES).toString('base64url');

/** SHA-256 là đủ, vì token ngẫu nhiên 256 bit không thể đoán dần như mật khẩu. */
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
