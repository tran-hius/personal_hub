/**
 * Màu của chấm chủ đề, theo thứ tự chủ đề. Màu chỉ để nhìn nhanh, tên luôn đứng cạnh.
 * Sáu màu đã được kiểm tra: người mù màu vẫn phân biệt được hai màu đứng cạnh nhau.
 */
const COLORS = ['#2fae86', '#dd7a35', '#3b98da', '#d45c97', '#b98a1f', '#9576de'];

/** Khóa là `id` ở trang quản trị, `slug` ở trang công khai. */
export const topicColors = (keys: string[]): Map<string, string> =>
  new Map(keys.map((key, index) => [key, COLORS[index % COLORS.length] ?? 'currentColor']));
