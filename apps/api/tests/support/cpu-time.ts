/**
 * Số mili giây CPU mà `work` thật sự dùng. Không đo bằng đồng hồ, vì máy kiểm tra trên GitHub chạy nhiều việc
 * cùng lúc, nên phần lớn thời gian trôi qua là đứng đợi tới lượt.
 */
export function cpuTimeOf(work: () => void): number {
  const before = process.threadCpuUsage();
  work();
  const { user, system } = process.threadCpuUsage(before);
  return (user + system) / 1000;
}
