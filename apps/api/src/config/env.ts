import { z } from 'zod';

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

const envSchema = z
  .object({
    HOST: z.string().min(1).default('127.0.0.1'),
    PORT: integerSchema(1, 65_535).default(3000),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    MONGODB_URI: mongodbUriSchema,
    ACCESS_TOKEN_SECRET: z.string().regex(/^\S{43,}$/),
    WEB_ORIGIN: originSchema,
    TRUST_PROXY_HOPS: integerSchema(0, 5).default(0),
    CLOUDINARY_URL: optional(cloudinaryUrlSchema),
    DEPLOY_HOOK_URL: optional(z.url({ protocol: /^https$/ })),
    CLEANUP_KEY: optional(z.string().regex(/^\S{43,}$/)),
    GEMINI_API_KEY: optional(z.string().regex(/^[\w.-]{20,}$/)),
    GEMINI_MODEL: optional(z.string().regex(/^[\w.-]+$/)),
  })
  .refine(
    // Khóa dọn nằm ở dịch vụ lịch bên ngoài. Dùng chung thì lộ nó là tự tạo được token quản trị.
    ({ CLEANUP_KEY, ACCESS_TOKEN_SECRET }) => CLEANUP_KEY !== ACCESS_TOKEN_SECRET,
    { path: ['CLEANUP_KEY'] },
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
  CLOUDINARY_URL: 'dạng cloudinary://khóa:bí-mật@tên-cloud, hoặc để trống',
  DEPLOY_HOOK_URL: 'địa chỉ https của nơi đăng web, hoặc để trống',
  CLEANUP_KEY: 'chuỗi ngẫu nhiên từ 43 ký tự khác ACCESS_TOKEN_SECRET, hoặc để trống',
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
  cloudinary: { cloudName: string; apiKey: string; apiSecret: string } | null;
  deployHookUrl: string | null;
  cleanupKey: string | null;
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
    cloudinary: data.CLOUDINARY_URL ?? null,
    deployHookUrl: data.DEPLOY_HOOK_URL ?? null,
    cleanupKey: data.CLEANUP_KEY ?? null,
    gemini: {
      apiKey: data.GEMINI_API_KEY ?? null,
      model: data.GEMINI_MODEL ?? DEFAULT_MODEL,
    },
  };
}
