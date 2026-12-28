/** Tài khoản, phiên đăng nhập và số lần nhập sai không được sao lưu, để file sao lưu không chứa gì dùng để đăng nhập được. */
export const CONTENT_COLLECTIONS = [
  'articles',
  'article_revisions',
  'topics',
  'series',
  'media',
  'settings',
  'article_views',
  'referrer_views',
] as const;
/**
 * Khôi phục chỉ thêm những dòng còn thiếu, không thay cả bảng: nhật ký để không mất dấu những gì đã làm,
 * ý tưởng và từ điển vì file sao lưu cũ không có, mà thay bằng danh sách trống là mất hết.
 */
export const MERGED_COLLECTIONS = ['audit_logs', 'ideas', 'glossary'] as const;
export const BACKUP_COLLECTIONS = [...CONTENT_COLLECTIONS, ...MERGED_COLLECTIONS] as const;

export type BackupCollection = (typeof BACKUP_COLLECTIONS)[number];
/** Document giữ nguyên như trong database, vì sao lưu không cần biết bên trong có gì. */
export type RawDocument = { _id: unknown; [field: string]: unknown };
export type BackupData = Record<BackupCollection, RawDocument[]>;
export type Backup = { database: string; createdAt: Date; data: BackupData };

/** Những gì của database hiện tại mà lần khôi phục phải tôn trọng. */
export type CurrentState = {
  /** Bài đang là nháp, trong thùng rác hoặc đã xóa hẳn. */
  hiddenArticleIds: Set<string>;
  contentVersion: number;
};

const numberOf = (value: unknown) => (typeof value === 'number' ? value : 0);

/**
 * Chỉnh lại dữ liệu cũ trước khi đưa vào database:
 * - Bài mà chủ trang đã gỡ, bỏ thùng rác hay xóa hẳn sau lần sao lưu thì trở về nháp, không tự hiện ra cho người đọc.
 * - Phiên bản nội dung lớn hơn mọi số từng dùng, để trang công khai biết là phải tạo lại.
 */
export function prepareRestore(data: BackupData, current: CurrentState): BackupData {
  const articles = data.articles.map((article) =>
    current.hiddenArticleIds.has(String(article._id)) && article.status === 'published'
      ? { ...article, status: 'draft', pinnedAt: null, version: numberOf(article.version) + 1 }
      : article,
  );
  const settings = data.settings.map((site) => ({
    ...site,
    contentVersion: Math.max(numberOf(site.contentVersion), current.contentVersion) + 1,
    buildRequestedAt: null,
    buildError: null,
  }));
  return { ...data, articles, settings };
}
