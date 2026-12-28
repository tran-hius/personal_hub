import { isIP, isIPv6 } from 'node:net';

const IPV4_MAPPED_PREFIX = '::ffff:';
const IPV6_GROUPS = 8;
/** Mỗi thuê bao IPv6 thường được cấp cả một mạng /64, nên đếm theo từng địa chỉ thì không chặn được gì. */
const NETWORK_GROUPS = 4;

/** Mọi người không rõ địa chỉ dùng chung một khóa. */
export const UNKNOWN_CLIENT = 'unknown';

/** Khóa để đếm số lần gọi của một người, từ địa chỉ mạng của họ. */
export function clientKey(ip: string | undefined): string {
  // Đếm sai số lớp proxy thì `ip` có thể là chữ bất kỳ do người gọi tự ghi, dài bao nhiêu cũng được.
  if (!ip || isIP(ip) === 0) return UNKNOWN_CLIENT;
  if (ip.startsWith(IPV4_MAPPED_PREFIX)) return ip.slice(IPV4_MAPPED_PREFIX.length);
  if (!isIPv6(ip)) return ip;

  const [head = '', tail] = ip.split('::');
  const groupsOf = (part: string) => part.split(':').filter(Boolean);
  const [start, end] = [groupsOf(head), groupsOf(tail ?? '')];
  const zeros = Array<string>(Math.max(0, IPV6_GROUPS - start.length - end.length)).fill('0');
  return [...start, ...zeros, ...end].slice(0, NETWORK_GROUPS).join(':');
}
