declare const transactionBrand: unique symbol;

/** Thẻ của một transaction đang chạy. Service chỉ chuyển nó cho repository, không đọc bên trong. */
export type Transaction = { readonly [transactionBrand]: true };

export interface TransactionRunner {
  /**
   * Mọi thay đổi trong `work` cùng thành công hoặc cùng bị hủy khi `work` ném lỗi.
   * `work` có thể bị chạy lại khi có xung đột, nên không gọi dịch vụ bên ngoài ở trong đó.
   */
  run<T>(work: (transaction: Transaction) => Promise<T>): Promise<T>;
}
