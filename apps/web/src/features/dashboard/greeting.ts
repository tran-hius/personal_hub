/** Lời chào theo giờ trên máy của chủ trang. */
export function greetingAt(hour: number): string {
  if (hour < 4 || hour >= 18) return 'Good evening';
  if (hour < 11) return 'Good morning';
  return 'Good afternoon';
}
