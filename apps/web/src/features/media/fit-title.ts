type Frame = {
  width: number;
  maxLines: number;
  /** Độ rộng của một dòng chữ ở cỡ `size`. */
  measure: (text: string, size: number) => number;
};

const SIZES = [84, 72, 60, 48];

/** Cắt một chữ dài hơn cả dòng thành nhiều khúc vừa dòng. */
function splitWord(word: string, fits: (text: string) => boolean): string[] {
  const pieces: string[] = [];
  let piece = '';
  for (const character of word) {
    if (piece !== '' && !fits(piece + character)) {
      pieces.push(piece);
      piece = '';
    }
    piece += character;
  }
  return [...pieces, piece];
}

function wrap(title: string, fits: (text: string) => boolean): string[] {
  const words = title
    .trim()
    .split(/\s+/)
    .flatMap((word) => splitWord(word, fits));
  const lines: string[] = [];
  for (const word of words) {
    const last = lines.at(-1);
    if (last !== undefined && fits(`${last} ${word}`)) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** Chữ to nhất mà tiêu đề vẫn nằm gọn trong khung. Dài quá thì cắt ở dòng cuối. */
export function fitTitle(title: string, { width, maxLines, measure }: Frame) {
  for (const size of SIZES) {
    const lines = wrap(title, (text) => measure(text, size) <= width);
    if (lines.length <= maxLines) return { size, lines };
  }
  const size = SIZES.at(-1) ?? 0;
  const fits = (text: string) => measure(text, size) <= width;
  const lines = wrap(title, fits).slice(0, maxLines);
  let last = lines.pop() ?? '';
  while (last !== '' && !fits(`${last}…`)) last = last.slice(0, -1);
  return { size, lines: [...lines, `${last.trimEnd()}…`] };
}
