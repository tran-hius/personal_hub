export type DiffLine = { kind: 'same' | 'added' | 'removed'; text: string };

/** Quá số này thì bảng so sánh tốn quá nhiều bộ nhớ, nên coi phần giữa là thay toàn bộ. */
const MAX_CELLS = 4_000_000;

const linesOf = (kind: DiffLine['kind'], texts: string[]) =>
  texts.map((text): DiffLine => ({ kind, text }));

/** Số dòng chung dài nhất của `before` từ dòng `i` và `after` từ dòng `j`. */
type CommonLength = (i: number, j: number) => number;

function commonLengths(before: string[], after: string[]): CommonLength {
  const width = after.length + 1;
  // Hàng và cột cuối luôn bằng 0, ứng với lúc một bên đã hết dòng.
  const cells = new Uint32Array((before.length + 1) * width);
  const lengthAt: CommonLength = (i, j) => cells[i * width + j] ?? 0;
  for (let i = before.length - 1; i >= 0; i--)
    for (let j = after.length - 1; j >= 0; j--)
      cells[i * width + j] =
        before[i] === after[j]
          ? lengthAt(i + 1, j + 1) + 1
          : Math.max(lengthAt(i + 1, j), lengthAt(i, j + 1));
  return lengthAt;
}

/** Đi từ đầu hai bản, mỗi bước chọn hướng còn giữ được nhiều dòng chung nhất. */
function diffMiddle(before: string[], after: string[]): DiffLine[] {
  if (before.length * after.length > MAX_CELLS)
    return [...linesOf('removed', before), ...linesOf('added', after)];
  const lengthAt = commonLengths(before, after);
  const kindAt = (i: number, j: number): DiffLine['kind'] => {
    if (before[i] === after[j]) return 'same';
    return lengthAt(i + 1, j) >= lengthAt(i, j + 1) ? 'removed' : 'added';
  };
  const result: DiffLine[] = [];
  let [i, j] = [0, 0];
  while (i < before.length && j < after.length) {
    const kind = kindAt(i, j);
    result.push({ kind, text: (kind === 'added' ? after[j] : before[i]) ?? '' });
    if (kind !== 'added') i++;
    if (kind !== 'removed') j++;
  }
  return [...result, ...linesOf('removed', before.slice(i)), ...linesOf('added', after.slice(j))];
}

/** So từng dòng của hai bản. Phần đầu và phần cuối giống nhau được bỏ qua để chạy nhanh. */
export function diffLines(beforeText: string, afterText: string): DiffLine[] {
  const [before, after] = [beforeText.split('\n'), afterText.split('\n')];
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  let end = 0;
  const shorter = Math.min(before.length, after.length) - start;
  while (end < shorter && before.at(-1 - end) === after.at(-1 - end)) end++;
  return [
    ...linesOf('same', before.slice(0, start)),
    ...diffMiddle(before.slice(start, before.length - end), after.slice(start, after.length - end)),
    ...linesOf('same', before.slice(before.length - end)),
  ];
}
