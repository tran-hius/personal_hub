import { mkdtemp, readdir, readFile, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { ObjectId } from 'mongodb';
import { beforeEach, describe, expect, test } from 'vitest';
import {
  BACKUP_COLLECTIONS,
  prepareRestore,
  type BackupData,
  type RawDocument,
} from '../../src/entities/backup.ts';
import { readBackupFile, writeBackupFile } from '../../src/repositories/backup-file.ts';

const AT = new Date('2026-12-27T02:00:00.000Z');
const dataWith = (change: Partial<BackupData>): BackupData => ({
  ...(Object.fromEntries(BACKUP_COLLECTIONS.map((name) => [name, []])) as unknown as BackupData),
  ...change,
});
const article = (change: Partial<RawDocument> = {}): RawDocument => ({
  _id: new ObjectId(),
  title: 'Bài "đặc biệt"\n\u2028 với {"$oid": "x"}',
  status: 'published',
  pinnedAt: AT,
  version: 3,
  topicIds: [new ObjectId()],
  ...change,
});

describe('file sao lưu', () => {
  let folder = '';
  beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), 'sao-luu-'));
  });
  const backup = {
    database: 'personal_hub',
    createdAt: AT,
    data: dataWith({
      articles: [article(), article({ pinnedAt: null })],
      settings: [{ _id: 'site', contentVersion: 7 }],
    }),
  };

  test('đọc lại giống hệt lúc ghi, kể cả mã, ngày và ký tự lạ', async () => {
    const file = await writeBackupFile(path.join(folder, 'chua-co'), backup);
    expect(path.basename(file)).toBe('personal_hub-2026-12-27T02-00-00.jsonl.gz');
    const read = await readBackupFile(file);
    expect(read).toEqual(backup);
    expect(read.data.articles[0]?._id).toBeInstanceOf(ObjectId);
    expect(await readdir(path.dirname(file))).toHaveLength(1);
  });

  test('file bị cắt ngang hoặc thiếu dòng thì bị từ chối', async () => {
    const file = await writeBackupFile(folder, backup);
    const bytes = await readFile(file);
    const lines = gunzipSync(bytes).toString().split('\n');
    const missing = path.join(folder, 'thieu.gz');
    await writeFile(missing, gzipSync(lines.toSpliced(1, 1).join('\n')));
    await expect(readBackupFile(missing)).rejects.toThrow('hỏng hoặc chưa ghi xong');
    await truncate(file, bytes.length - 20);
    await expect(readBackupFile(file)).rejects.toThrow();
    await expect(readBackupFile(path.join(folder, 'khong-co.gz'))).rejects.toThrow('ENOENT');
  });
});

describe('chuẩn bị khôi phục', () => {
  test('bài đã gỡ hoặc xóa thì về nháp, bài khác giữ nguyên', () => {
    const [purged, kept, draft] = [article(), article(), article({ status: 'draft' })];
    const hiddenArticleIds = new Set([String(purged._id), String(draft._id)]);
    const { articles } = prepareRestore(dataWith({ articles: [purged, kept, draft] }), {
      hiddenArticleIds,
      contentVersion: 0,
    });
    expect(articles).toEqual([
      { ...purged, status: 'draft', pinnedAt: null, version: 4 },
      kept,
      draft,
    ]);
  });

  test.each([
    [20, 7],
    [7, 20],
  ])('số phiên bản lớn hơn cả hai bên (đang có %i, bản cũ %i)', (contentVersion, saved) => {
    const settings = [
      { _id: 'site', contentVersion: saved, buildRequestedAt: AT, buildError: 'x' },
    ];
    const current = { hiddenArticleIds: new Set<string>(), contentVersion };
    expect(prepareRestore(dataWith({ settings }), current).settings).toEqual([
      { _id: 'site', contentVersion: 21, buildRequestedAt: null, buildError: null },
    ]);
  });
});
