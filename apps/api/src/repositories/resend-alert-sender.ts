import type { AlertMessage, AlertSender } from '../interfaces/alert-sender.ts';

const SEND_URL = 'https://api.resend.com/emails';
const TIMEOUT_MS = 10_000;
/** Địa chỉ gửi dùng thử của Resend. Chỉ gửi được tới chính email đã đăng ký tài khoản. */
const FROM = 'HieuTran.in <onboarding@resend.dev>';

export class ResendAlertSender implements AlertSender {
  readonly #apiKey: string;
  readonly #to: string;

  constructor({ apiKey, to }: { apiKey: string; to: string }) {
    this.#apiKey = apiKey;
    this.#to = to;
  }

  async send({ subject, text }: AlertMessage): Promise<void> {
    const response = await fetch(SEND_URL, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Authorization: `Bearer ${this.#apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [this.#to], subject, text }),
    }).catch(() => null);
    if (!response) throw new Error("Couldn't reach the email service");
    if (!response.ok) throw new Error(`The email service refused (HTTP ${response.status})`);
  }
}
