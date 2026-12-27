import { foldText } from '../../components/fold-text.ts';

/** Mọi từ đã gõ đều phải có trong tên, không cần đúng thứ tự. */
export function matches(label: string, typed: string): boolean {
  const name = foldText(label);
  return foldText(typed)
    .split(/\s+/)
    .every((word) => name.includes(word));
}
