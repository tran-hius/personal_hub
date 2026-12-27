import { useId } from 'react';
import { SIDE_PEAKS, TALL_PEAK } from './mountain-paths.ts';

type PeakLayerProps = { path: string; tone: 'back' | 'front' };

/** Màu nhạt dần về chân núi như có hơi sương, nên lớp đồi phía trước vẫn tách ra rõ. */
function PeakLayer({ path, tone }: PeakLayerProps) {
  const haze = useId();
  return (
    <g className={`peak-${tone}`}>
      <linearGradient id={haze} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="20" y2="190">
        <stop className="peak-summit" />
        <stop className="peak-haze" offset="1" />
      </linearGradient>
      <path d={path} fill={`url(#${haze})`} />
    </g>
  );
}

/** Dãy núi xa ở chân trời, nằm sau mọi lớp đồi. */
export const Mountains = () => (
  <svg viewBox="0 0 1600 400" className="ridge ridge-mountain">
    <PeakLayer path={TALL_PEAK} tone="back" />
    <PeakLayer path={SIDE_PEAKS} tone="front" />
  </svg>
);
