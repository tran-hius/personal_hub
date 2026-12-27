import { createInterface, type Interface } from 'node:readline';
import { Writable } from 'node:stream';

/**
 * Hỏi đáp ở dòng lệnh. Màn hình chỉ hiện chữ đang gõ trong lúc chờ một câu hỏi thường,
 * nên mật khẩu không lộ ra, kể cả khi dán nhiều dòng cùng lúc.
 */
export class TerminalPrompt {
  readonly #terminal: Interface;
  readonly #lines: string[] = [];
  #isEchoing = false;
  #deliver: ((line: string) => void) | null = null;

  constructor() {
    if (!process.stdin.isTTY)
      throw new Error('Lệnh này cần chạy trực tiếp trong cửa sổ dòng lệnh.');

    const output = new Writable({
      write: (chunk: Buffer, _encoding, done) => {
        if (this.#isEchoing) process.stdout.write(chunk);
        done();
      },
    });
    this.#terminal = createInterface({ input: process.stdin, output, terminal: true });
    this.#terminal.on('line', (line) => {
      this.#receive(line);
    });
    this.#terminal.once('SIGINT', () => process.exit(130));
  }

  async ask(question: string): Promise<string> {
    this.#isEchoing = true;
    this.#terminal.setPrompt(question);
    this.#terminal.prompt();
    return this.#nextLine();
  }

  async askHidden(question: string): Promise<string> {
    process.stdout.write(question);
    const answer = await this.#nextLine();
    process.stdout.write('\n');
    return answer;
  }

  close(): void {
    this.#terminal.close();
  }

  #receive(line: string): void {
    // Tắt ngay khi xong một dòng, trước khi dòng dán tiếp theo được xử lý.
    this.#isEchoing = false;
    if (this.#deliver) this.#deliver(line);
    else this.#lines.push(line);
    this.#deliver = null;
  }

  #nextLine(): Promise<string> {
    const waiting = this.#lines.shift();
    if (waiting !== undefined) {
      this.#isEchoing = false;
      return Promise.resolve(waiting);
    }
    return new Promise((resolve) => {
      this.#deliver = resolve;
    });
  }
}
