/**
 * React Router bỏ cuộc khi tạo một trang quá 10 giây, và bản đang dùng không có cách nào đổi số đó.
 * Một bài rất dài, hay danh sách tìm kiếm của vài trăm bài, sẽ làm cả website không cập nhật được nữa.
 * File này được nạp trước khi chạy React Router, chỉ trong tiến trình tạo trang.
 */
const PAGE_TIMEOUT_MS = 5 * 60_000;

const createTimeout = AbortSignal.timeout.bind(AbortSignal);
AbortSignal.timeout = (milliseconds) => createTimeout(Math.max(milliseconds, PAGE_TIMEOUT_MS));
