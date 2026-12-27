import path from 'node:path';
import { readMongodbUri } from './config/env.ts';
import { connectMongo } from './config/mongo.ts';
import { readBackupFile, writeBackupFile } from './repositories/backup-file.ts';
import { MongoBackupStore } from './repositories/mongo-backup-store.ts';
import { TerminalPrompt } from './terminal-prompt.ts';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '../../..');

type Target = { store: MongoBackupStore; database: string; host: string; folder: string };

/** Mã nguồn sẽ công khai, nên bản sao lưu không được nằm trong thư mục dự án. */
function readBackupFolder(): string {
  const folder = process.env.BACKUP_DIR;
  if (!folder || !path.isAbsolute(folder))
    throw new Error('BACKUP_DIR cần là đường dẫn đầy đủ, ví dụ D:\\personal-hub-backup');
  const relative = path.relative(PROJECT_ROOT, folder);
  const isOutside =
    relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative);
  if (!isOutside)
    throw new Error('BACKUP_DIR phải nằm ngoài thư mục dự án, vì mã nguồn sẽ được công khai.');
  return folder;
}

/** Sao lưu xong thì đọc lại ngay, để chắc rằng file dùng được. */
async function backUp({ store, database, folder }: Target): Promise<string> {
  const file = await writeBackupFile(folder, {
    database,
    createdAt: new Date(),
    data: await store.read(),
  });
  const { data } = await readBackupFile(file);
  return `Đã sao lưu ${data.articles.length} bài vào ${file}`;
}

async function confirmReplace(database: string): Promise<void> {
  const prompt = new TerminalPrompt();
  try {
    const typed = await prompt.ask(`Gõ lại tên database (${database}) để đồng ý thay: `);
    if (typed.trim() !== database) throw new Error('Tên không khớp. Chưa thay đổi gì.');
  } finally {
    prompt.close();
  }
}

async function restore(target: Target, file: string | undefined): Promise<string> {
  if (!file) throw new Error('Thiếu đường dẫn file sao lưu, đặt nó ở cuối lệnh.');
  const { createdAt, data } = await readBackupFile(file);
  console.log(
    `Bản sao lưu lúc ${createdAt.toLocaleString('vi-VN')}, có ${data.articles.length} bài.`,
  );
  console.log(`Toàn bộ nội dung đang có trong "${target.database}" ở ${target.host} sẽ bị thay.`);
  await confirmReplace(target.database);
  console.log(`Giữ lại bản hiện tại trước. ${await backUp(target)}`);
  await target.store.replace(data);
  return 'Đã khôi phục. Khởi động lại API để trang công khai được tạo lại.';
}

/** Nơi đang kết nối tới, không kèm tên và mật khẩu. Để thấy ngay đang thay dữ liệu trên máy hay trên mạng. */
const hostOf = (uri: string) => uri.replace(/^[^/]*\/\/(?:[^/@]*@)?/, '').split('/')[0] ?? '';

async function run(target: Target): Promise<string> {
  const [command, file] = process.argv.slice(2);
  if (command === 'backup') return backUp(target);
  if (command === 'restore') return restore(target, file);
  throw new Error('Lệnh cần là backup hoặc restore');
}

try {
  const folder = readBackupFolder();
  const uri = readMongodbUri(process.env);
  const { client, db } = await connectMongo(uri);
  try {
    const store = new MongoBackupStore(client, db);
    console.log(await run({ store, database: db.databaseName, host: hostOf(uri), folder }));
  } finally {
    await client.close();
  }
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
