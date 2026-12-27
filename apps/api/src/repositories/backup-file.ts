import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGunzip, createGzip } from 'node:zlib';
import { BSON } from 'mongodb';
import {
  BACKUP_COLLECTIONS,
  type Backup,
  type BackupCollection,
  type BackupData,
  type RawDocument,
} from '../entities/backup.ts';

const { EJSON } = BSON;
const FORMAT = 1;
const BROKEN = 'File sao lưu bị hỏng hoặc chưa ghi xong';

/** Mỗi dòng là một trong ba loại: thông tin chung, một document, và số document để biết file có đủ không. */
type Header = { format: number; database: string; createdAt: Date };
type Line = Header | { collection: BackupCollection; document: RawDocument } | { total: number };

const totalOf = (data: BackupData) =>
  Object.values(data).reduce((sum, documents) => sum + documents.length, 0);

/** Hai ký tự này cũng bị coi là xuống dòng khi đọc file theo từng dòng. */
const escapeSeparators = (json: string) =>
  json.replaceAll('\u2028', '\\u2028').replaceAll('\u2029', '\\u2029');

function* linesOf({ database, createdAt, data }: Backup): Generator<string> {
  // EJSON giữ đúng kiểu ngày và mã của MongoDB, JSON thường thì không.
  const encode = (line: Line) => `${escapeSeparators(EJSON.stringify(line))}\n`;
  yield encode({ format: FORMAT, database, createdAt });
  for (const collection of BACKUP_COLLECTIONS)
    for (const document of data[collection]) yield encode({ collection, document });
  yield encode({ total: totalOf(data) });
}

/**
 * Ghi vào `folder` và trả về đường dẫn. File chỉ có tên chính thức khi đã ghi xong hết.
 * Trong file có cả bài nháp, nên chỉ chủ của máy đọc được. Windows bỏ qua phần quyền này.
 */
export async function writeBackupFile(folder: string, backup: Backup): Promise<string> {
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const time = backup.createdAt.toISOString().slice(0, 19).replaceAll(':', '-');
  const file = path.join(folder, `${backup.database}-${time}.jsonl.gz`);
  const unfinished = `${file}.dang-ghi`;
  await pipeline(
    Readable.from(linesOf(backup)),
    createGzip(),
    createWriteStream(unfinished, { mode: 0o600 }),
  );
  await rename(unfinished, file);
  return file;
}

const emptyData = (): BackupData =>
  Object.fromEntries(BACKUP_COLLECTIONS.map((name) => [name, []])) as unknown as BackupData;

export async function readBackupFile(file: string): Promise<Backup> {
  const data = emptyData();
  let header: Header | null = null;
  let total: number | null = null;
  const source = createReadStream(file);
  const unzipped = source.pipe(createGunzip());
  // Lỗi khi đọc file không tự chuyển sang luồng giải nén, nên phải nối bằng tay.
  source.on('error', (error) => unzipped.destroy(error));
  for await (const text of createInterface({ input: unzipped, crlfDelay: Infinity })) {
    const line = EJSON.parse(text) as Line;
    if ('format' in line) header = line;
    else if ('total' in line) total = line.total;
    else data[line.collection].push(line.document);
  }
  // Bản sao lưu nào cũng có thiết lập, nên thiếu nó là file rỗng hoặc của nơi khác.
  const isComplete = total === totalOf(data) && data.settings.length === 1;
  if (header?.format !== FORMAT || !isComplete) throw new Error(BROKEN);
  return { database: header.database, createdAt: header.createdAt, data };
}
