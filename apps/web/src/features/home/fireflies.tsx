import type { CSSProperties } from 'react';

/** Chỗ đậu theo phần trăm của khung đồi, quãng bay theo pixel, nhịp bay và nhịp sáng theo giây. */
const FIREFLIES = [
  { x: 69.5, y: 33.7, dx: 26, dy: -20, fly: 9.5, blink: 3.4 },
  { x: 63.1, y: 31.1, dx: -30, dy: -24, fly: 11.2, blink: 4.3 },
  { x: 73.2, y: 39.9, dx: -22, dy: -16, fly: 8.3, blink: 2.9 },
  { x: 82.4, y: 32.3, dx: 28, dy: -26, fly: 10.4, blink: 3.8 },
  { x: 52.5, y: 44.5, dx: 24, dy: -18, fly: 12.1, blink: 4.7 },
];

type Firefly = (typeof FIREFLIES)[number];

const styleOf = ({ x, y, dx, dy, fly, blink }: Firefly) =>
  ({
    left: `${x}%`,
    top: `${y}%`,
    '--dx': `${dx}px`,
    '--dy': `${dy}px`,
    '--fly': `${fly}s`,
    '--blink': `${blink}s`,
  }) as CSSProperties;

/** Vài con đom đóm trên bãi cỏ, đi cùng lớp đồi gần. */
export const Fireflies = () => (
  <div className="ridge ridge-near fireflies">
    {FIREFLIES.map((firefly) => (
      <span key={firefly.x} style={styleOf(firefly)} />
    ))}
  </div>
);
