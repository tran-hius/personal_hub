const MAX_SESSIONS = 20;
const MAX_LINKS = 300;

/**
 * Link mà công cụ tìm tin đã trả về cho từng phiên, để câu hỏi sau vẫn đọc được "bài đầu tiên".
 * Giữ ở máy chủ vì trình duyệt và model đều không phải nơi đáng tin để nói link nào được phép mở.
 * Khởi động lại máy chủ thì quên, và trợ lý chỉ cần tìm lại.
 */
export class FoundLinks {
  readonly #bySession = new Map<string, Set<string>>();

  add(sessionId: string, links: Iterable<string>): void {
    const known = this.of(sessionId);
    const all = [...known, ...links];
    // Xóa rồi thêm lại, để phiên vừa dùng nằm cuối và phiên lâu không dùng bị bỏ trước.
    this.#bySession.delete(sessionId);
    this.#bySession.set(sessionId, new Set(all.slice(-MAX_LINKS)));
    const [oldest] = this.#bySession.keys();
    if (this.#bySession.size > MAX_SESSIONS && oldest !== undefined) this.#bySession.delete(oldest);
  }

  of = (sessionId: string): ReadonlySet<string> => this.#bySession.get(sessionId) ?? new Set();
}
