export type AlertMessage = { subject: string; text: string };

/** Kênh báo ra ngoài website. Không gửi được thì ném lỗi, thông báo lỗi không chứa khóa hay địa chỉ nhận. */
export interface AlertSender {
  send(message: AlertMessage): Promise<void>;
}
