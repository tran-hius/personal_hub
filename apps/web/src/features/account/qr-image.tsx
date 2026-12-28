import { useMemo } from 'react';
import { qrMatrix } from './qr-code.ts';

/** Viền trắng bốn ô quanh mã, thiếu nó thì nhiều máy quét không nhận ra. */
const QUIET = 4;

/** Luôn đen trên trắng, vì nhiều ứng dụng không đọc được mã đảo màu. */
export function QrImage({ text }: { text: string }) {
  const { path, size } = useMemo(() => {
    const matrix = qrMatrix(text);
    const cells = matrix.flatMap((row, y) =>
      row.flatMap((isDark, x) => (isDark ? [`M${x + QUIET} ${y + QUIET}h1v1h-1z`] : [])),
    );
    return { path: cells.join(''), size: matrix.length + 2 * QUIET };
  }, [text]);
  return (
    <svg
      role="img"
      aria-label="QR code for your authenticator app"
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className="w-52 max-w-full rounded-md bg-white"
    >
      <path d={path} fill="#000" />
    </svg>
  );
}
