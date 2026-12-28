import { z } from 'zod';
import type { ClientIpHeader } from '../types/client-ip-header.ts';

const integerSchema = (min: number, max: number) =>
  z.string().regex(/^\d+$/).transform(Number).pipe(z.int().min(min).max(max));

/** Đúng phần gốc như trình duyệt gửi trong header Origin: không có gạch chéo hay đường dẫn phía sau. */
const originSchema = z
  .string()
  .refine((value) => URL.canParse(value) && new URL(value).origin === value);

/** Bắt buộc có tên database, vì thiếu nó thì MongoDB lặng lẽ dùng database `test`. */
const mongodbUriSchema = z.string().regex(/^mongodb(?:\+srv)?:\/\/[^/\s]+\/[^/?\s]+(?:\?\S*)?$/);

/** Dạng Cloudinary hiện sẵn trong trang tài khoản. */
const cloudinaryUrlSchema = z
  .string()
  .regex(/^cloudinary:\/\/\w+:[\w-]+@[\w-]+$/)
  .transform((value) => {
    const { hostname: cloudName, username: apiKey, password: apiSecret } = new URL(value);
    return { cloudName, apiKey, apiSecret };
  });

/** Biến để trống trong `.env` cũng coi như chưa có. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());
/** Như trên, và chưa có thì đọc ra `null`. */
const orNull = <T extends z.ZodType>(schema: T) =>
  optional(schema).transform((value) => value ?? null);

const keySchema = z.string().regex(/^\S{43,}$/);

const envSchema = z
  .object({
    HOST: z.string().min(1).default('127.0.0.1'),
    PORT: integerSchema(1, 65_535).default(3000),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    MONGODB_URI: mongodbUriSchema,
    ACCESS_TOKEN_SECRET: keySchema,
    WEB_ORIGIN: originSchema,
    TRUST_PROXY_HOPS: integerSchema(0, 5).default(0),
    CLIENT_IP_HEADER: orNull(z.literal('cf-connecting-ip' satisfies ClientIpHeader)),
    CLOUDINARY_URL: orNull(cloudinaryUrlSchema),
    DEPLOY_HOOK_URL: orNull(z.url({ protocol: /^https$/ })),
    CLEANUP_KEY: orNull(keySchema),
    BUILD_KEY: orNull(keySchema),
    RESEND_API_KEY: orNull(z.string().regex(/^re_\w{10,}$/)),
    ALERT_EMAIL_TO: orNull(z.email()),
    GEMINI_API_KEY: orNull(z.string().regex(/^[\w.-]{20,}$/)),
    GEMINI_MODEL: optional(z.string().regex(/^[\w.-]+$/)),
  })
  .refine(
    // Khóa dọn nằm ở dịch vụ lịch bên ngoài. Dùng chung thì lộ nó là tự tạo được token quản trị.
    ({ CLEANUP_KEY, ACCESS_TOKEN_SECRET }) => CLEANUP_KEY !== ACCESS_TOKEN_SECRET,
    { path: ['CLEANUP_KEY'] },
  )
  .refine(
    // Khóa tạo trang nằm ở nơi build, nơi có nhiều thư viện chạy hơn.
    ({ BUILD_KEY, CLEANUP_KEY, ACCESS_TOKEN_SECRET }) =>
      BUILD_KEY === null || ![CLEANUP_KEY, ACCESS_TOKEN_SECRET].includes(BUILD_KEY),
    { path: ['BUILD_KEY'] },
  );

const DEFAULT_MODEL = 'gemini-3.8-flash';

const EXPECTED: Record<keyof z.infer<typeof envSchema>, string> = {
  HOST: 'địa chỉ mạng, ví dụ 127.0.0.1',
  PORT: 'số nguyên từ 1 đến 65535',
  LOG_LEVEL: 'một trong: debug, info, warn, error',
  MONGODB_URI:
    'địa chỉ MongoDB có tên database, ví dụ mongodb://127.0.0.1:27017/personal_hub?replicaSet=rs0',
  ACCESS_TOKEN_SECRET: 'chuỗi ngẫu nhiên từ 43 ký tự, cách tạo có trong .env.example',
  WEB_ORIGIN: 'địa chỉ gốc của website, ví dụ http://localhost:5173, không có gạch chéo ở cuối',
  TRUST_PROXY_HOPS: 'số lớp proxy phía trước, từ 0 đến 5',
  CLIENT_IP_HEADER: 'cf-connecting-ip, hoặc để trống',
  CLOUDINARY_URL: 'dạng cloudinary://khóa:bí-mật@tên-cloud, hoặc để trống',
  DEPLOY_HOOK_URL: 'địa chỉ https của nơi đăng web, hoặc để trống',
  CLEANUP_KEY: 'chuỗi ngẫu nhiên từ 43 ký tự khác ACCESS_TOKEN_SECRET, hoặc để trống',
  BUILD_KEY: 'chuỗi ngẫu nhiên từ 43 ký tự khác hai khóa trên, hoặc để trống',
  RESEND_API_KEY: 'khóa bắt đầu bằng re_ lấy ở Resend, hoặc để trống',
  ALERT_EMAIL_TO: 'email nhận thông báo, hoặc để trống',
  GEMINI_API_KEY: 'khóa lấy ở Google AI Studio, hoặc để trống',
  GEMINI_MODEL: `tên model của Gemini, hoặc để trống để dùng ${DEFAULT_MODEL}`,
};

export type Env = {
  host: string;
  port: number;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  mongodbUri: string;
  accessTokenSecret: string;
  webOrigin: string;
  trustProxyHops: number;
  clientIpHeader: ClientIpHeader | null;
  cloudinary: { cloudName: string; apiKey: string; apiSecret: string } | null;
  deployHookUrl: string | null;
  cleanupKey: string | null;
  buildKey: string | null;
  /** Chỉ có khi đủ cả khóa lẫn email nhận. */
  alertEmail: { apiKey: string; to: string } | null;
  gemini: { apiKey: string | null; model: string };
};

/** Các lệnh chạy bằng tay chỉ cần địa chỉ database, không cần khóa bí mật của máy chủ. */
export function readMongodbUri(source: Record<string, string | undefined>): string {
  const result = mongodbUriSchema.safeParse(source.MONGODB_URI);
  if (!result.success) throw new Error(`MONGODB_URI cần ${EXPECTED.MONGODB_URI}`);
  return result.data;
}

/** Đọc cấu hình một lần lúc khởi động. Lỗi chỉ nêu tên biến, không nêu giá trị, vì giá trị có thể là bí mật. */
export function readEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const names = new Set(result.error.issues.map(({ path }) => path[0] as keyof typeof EXPECTED));
    const lines = [...names].map(
      (name) =>
        `- ${name} ${source[name] === undefined ? 'chưa có' : 'không hợp lệ'}, cần ${EXPECTED[name]}`,
    );
    throw new Error(`Biến môi trường chưa đúng:\n${lines.join('\n')}`);
  }

  const { data } = result;
  return {
    host: data.HOST,
    port: data.PORT,
    logLevel: data.LOG_LEVEL,
    mongodbUri: data.MONGODB_URI,
    accessTokenSecret: data.ACCESS_TOKEN_SECRET,
    webOrigin: data.WEB_ORIGIN,
    trustProxyHops: data.TRUST_PROXY_HOPS,
    clientIpHeader: data.CLIENT_IP_HEADER,
    cloudinary: data.CLOUDINARY_URL,
    deployHookUrl: data.DEPLOY_HOOK_URL,
    cleanupKey: data.CLEANUP_KEY,
    buildKey: data.BUILD_KEY,
    alertEmail:
      data.RESEND_API_KEY && data.ALERT_EMAIL_TO
        ? { apiKey: data.RESEND_API_KEY, to: data.ALERT_EMAIL_TO }
        : null,
    gemini: {
      apiKey: data.GEMINI_API_KEY,
      model: data.GEMINI_MODEL ?? DEFAULT_MODEL,
    },
  };
}
