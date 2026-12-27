/** Bỏ dấu tiếng Việt và nối bằng gạch ngang. Trả chuỗi rỗng khi không còn chữ hay số nào. */
export function toSlug(text: string, maxLength: number): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-/, '')
    .slice(0, maxLength)
    .replace(/-$/, '');
}
