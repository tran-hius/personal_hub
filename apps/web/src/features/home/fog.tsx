import type { CSSProperties } from 'react';

/** Mỗi dải sương: chỗ đứng và bề rộng theo phần trăm, quãng trôi theo phần trăm, nhịp theo giây. */
const BANDS = [
  { top: 6, left: -14, width: 70, drift: 20, fade: 0, span: 82, breathe: 15 },
  { top: 30, left: 34, width: 56, drift: -16, fade: 7, span: 68, breathe: 19 },
  { top: 52, left: -6, width: 88, drift: 12, fade: 3, span: 74, breathe: 23 },
  { top: 20, left: 60, width: 46, drift: -22, fade: 11, span: 90, breathe: 17 },
];

type Band = (typeof BANDS)[number];

const styleOf = ({ top, left, width, drift, fade, span, breathe }: Band) =>
  ({
    top: `${top}%`,
    left: `${left}%`,
    width: `${width}%`,
    '--drift': `${drift}%`,
    '--span': `${span}s`,
    '--breathe': `${breathe}s`,
    '--fade': `${fade}s`,
  }) as CSSProperties;

/**
 * Vài dải sương xanh lạnh ở vùng chân núi, trôi ngang thật chậm. Chỉ để trang trí nên trình đọc
 * màn hình bỏ qua. Là một lớp cảnh (`ridge`) nên nhận parallax chuột và trôi theo khi cuộn.
 */
export const Fog = () => (
  <div aria-hidden="true" className="ridge ridge-fog fog">
    {BANDS.map((band) => (
      <span key={band.top} style={styleOf(band)} />
    ))}
  </div>
);
