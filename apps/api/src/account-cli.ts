import type { z } from 'zod';
import { readMongodbUri } from './config/env.ts';
import { connectMongo } from './config/mongo.ts';
import { AccountService } from './services/account.service.ts';
import { AuditService } from './services/audit.service.ts';
import { ensureIndexes } from './repositories/indexes.ts';
import { createMongoRepositories } from './repositories/mongo-repositories.ts';
import { TerminalPrompt } from './terminal-prompt.ts';
import { newPasswordSchema, newUsernameSchema } from './validates/account.ts';

type Command = (accounts: AccountService, prompt: TerminalPrompt) => Promise<string>;

/** Hỏi lại tới khi hợp lệ, để gõ nhầm không phải chạy lại lệnh. */
async function askValid(
  schema: z.ZodType<string>,
  ask: () => Promise<string>,
  hint: string,
): Promise<string> {
  for (;;) {
    const result = schema.safeParse(await ask());
    if (result.success) return result.data;
    console.log(hint);
  }
}

async function askNewPassword(prompt: TerminalPrompt): Promise<string> {
  for (;;) {
    const password = await askValid(
      newPasswordSchema,
      () => prompt.askHidden('Mật khẩu mới (không hiện khi gõ): '),
      'Mật khẩu cần từ 12 đến 128 ký tự.',
    );
    if (password === (await prompt.askHidden('Nhập lại mật khẩu: '))) return password;
    console.log('Hai lần nhập không giống nhau, hãy nhập lại.');
  }
}

const createAccount: Command = async (accounts, prompt) => {
  const alreadyExists = 'Đã có tài khoản. Quên mật khẩu thì chạy: pnpm account:reset-password';
  if (await accounts.exists()) throw new Error(alreadyExists);

  const username = await askValid(
    newUsernameSchema,
    () => prompt.ask('Tên đăng nhập: '),
    'Tên cần từ 1 đến 50 ký tự.',
  );
  const password = await askNewPassword(prompt);
  if (!(await accounts.create({ username, password }))) throw new Error(alreadyExists);
  return `Đã tạo tài khoản "${username}".`;
};

const resetPassword: Command = async (accounts, prompt) => {
  if (!(await accounts.exists()))
    throw new Error('Chưa có tài khoản. Hãy chạy: pnpm account:create');
  await accounts.resetPassword(await askNewPassword(prompt));
  return 'Đã đổi mật khẩu. Mọi thiết bị đang đăng nhập sẽ phải đăng nhập lại.';
};

const COMMANDS: Record<string, Command> = {
  create: createAccount,
  'reset-password': resetPassword,
};

async function main(): Promise<void> {
  const command = COMMANDS[process.argv[2] ?? ''];
  if (!command) throw new Error('Lệnh cần là create hoặc reset-password');

  const mongodbUri = readMongodbUri(process.env);
  const prompt = new TerminalPrompt();
  try {
    const { client, db } = await connectMongo(mongodbUri);
    try {
      await ensureIndexes(db);
      const { admins, refreshTokens, transactions, auditLogs } = createMongoRepositories(
        client,
        db,
      );
      const clock = () => new Date();
      const audit = new AuditService(auditLogs, clock);
      const accounts = new AccountService({ admins, refreshTokens, transactions, audit, clock });
      console.log(`Database: ${db.databaseName}`);
      console.log(await command(accounts, prompt));
    } finally {
      await client.close();
    }
  } finally {
    prompt.close();
  }
}

try {
  await main();
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
