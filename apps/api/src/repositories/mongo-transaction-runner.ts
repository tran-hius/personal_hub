import type { ClientSession, MongoClient } from 'mongodb';
import type { Transaction, TransactionRunner } from '../interfaces/transaction-runner.ts';

/** Repository dùng hàm này để đưa transaction vào câu lệnh MongoDB. */
export const sessionOf = (transaction: Transaction) => transaction as unknown as ClientSession;

/** Cho các hàm chạy được cả trong lẫn ngoài transaction. */
export const optionsOf = (transaction?: Transaction): { session?: ClientSession } =>
  transaction ? { session: sessionOf(transaction) } : {};

export class MongoTransactionRunner implements TransactionRunner {
  readonly #client: MongoClient;

  constructor(client: MongoClient) {
    this.#client = client;
  }

  run<T>(work: (transaction: Transaction) => Promise<T>): Promise<T> {
    return this.#client.withSession((session) =>
      session.withTransaction(() => work(session as unknown as Transaction)),
    );
  }
}
