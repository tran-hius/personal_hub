/**
 * Bỏ dấu và chữ hoa, để gõ `gradient ngon doi` vẫn tìm ra. Mỗi ký tự vẫn là một ký tự,
 * nên vị trí tìm thấy trong bản đã bỏ dấu cũng là vị trí trong bản gốc.
 */
export const foldText = (text: string): string =>
  text
    .normalize('NFC')
    .replace(/[^\0-\x7f]/g, (char) => (char.normalize('NFD')[0] ?? char).replace(/[đĐ]/, 'd'))
    .replace(/[^a-z]/g, (char) => char.toLowerCase()[0] ?? char);
