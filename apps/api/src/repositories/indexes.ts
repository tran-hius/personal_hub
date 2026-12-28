import type { Db, IndexDescription } from 'mongodb';

const ONE_DAY_SECONDS = 24 * 60 * 60;
const ONE_YEAR_SECONDS = 365 * ONE_DAY_SECONDS;
/** Xóa document ngay khi tới thời điểm ghi trong trường được đánh index. */
const EXPIRE_AT_FIELD = { expireAfterSeconds: 0 };

/** strength 2: không phân biệt hoa thường, vẫn phân biệt dấu. Slug cũng không được trùng. */
const UNIQUE_NAMES: IndexDescription[] = [
  { key: { name: 1 }, unique: true, collation: { locale: 'vi', strength: 2 } },
  { key: { slug: 1 }, unique: true },
];

/** Khớp với mục 4 của docs/DATABASE_DESIGN.md. */
export const INDEXES: Record<string, IndexDescription[]> = {
  articles: [
    { key: { slug: 1 }, unique: true },
    { key: { status: 1, deletedAt: 1, type: 1, publishedAt: -1 } },
    { key: { topicIds: 1 } },
    { key: { mediaIds: 1 } },
    // Bài đang dùng không có trường purgeAt, kể cả null, nên không bao giờ nằm trong index này.
    // Không phải TTL: bài quá hạn do CleanupService xóa, để còn ghi nhật ký và dọn ảnh.
    { key: { purgeAt: 1 }, partialFilterExpression: { purgeAt: { $exists: true } } },
  ],
  topics: UNIQUE_NAMES,
  series: UNIQUE_NAMES,
  media: [{ key: { publicId: 1 }, unique: true }, { key: { state: 1, createdAt: 1 } }],
  refresh_tokens: [
    { key: { tokenHash: 1 }, unique: true },
    { key: { familyId: 1 } },
    { key: { expiresAt: 1 }, ...EXPIRE_AT_FIELD },
  ],
  auth_attempts: [{ key: { expiresAt: 1 }, ...EXPIRE_AT_FIELD }],
  known_devices: [
    { key: { tokenHash: 1 }, unique: true },
    { key: { expiresAt: 1 }, ...EXPIRE_AT_FIELD },
  ],
  audit_logs: [{ key: { at: 1 }, expireAfterSeconds: ONE_YEAR_SECONDS }],
  security_alerts: [
    { key: { firstAt: 1 }, expireAfterSeconds: 90 * ONE_DAY_SECONDS },
    { key: { kind: 1, firstAt: -1 } },
  ],
  security_counts: [{ key: { hour: 1 }, unique: true, expireAfterSeconds: 7 * ONE_DAY_SECONDS }],
  article_revisions: [{ key: { articleId: 1, createdAt: -1 } }, { key: { mediaIds: 1 } }],
  article_views: [{ key: { articleId: 1, day: 1 }, unique: true }, { key: { day: 1 } }],
  referrer_views: [
    { key: { host: 1, day: 1 }, unique: true },
    { key: { day: 1 }, expireAfterSeconds: ONE_YEAR_SECONDS },
  ],
};

/** Chạy mỗi lần khởi động. Index đã có và giống hệt thì MongoDB bỏ qua. */
export async function ensureIndexes(db: Db): Promise<void> {
  for (const [collection, indexes] of Object.entries(INDEXES)) {
    await db.collection(collection).createIndexes(indexes);
  }
}
