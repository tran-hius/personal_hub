import { useRef } from 'react';
import { Fireflies } from './fireflies.tsx';
import { Fog } from './fog.tsx';
import { FAR_RIDGE, NEAR_HILL, MEADOW_RIDGE } from './landscape-paths.ts';
import { Mountains } from './mountains.tsx';
import { usePointerParallax } from './pointer-parallax.ts';
import { Stargazer } from './stargazer.tsx';
import { useSkyMotion } from '../starfield/sky-motion.ts';

type RidgeProps = { path: string; name: string; isRepeat: boolean };

const Ridge = ({ path, name, isRepeat }: RidgeProps) => (
  <svg viewBox="0 0 1600 400" className={`ridge ${name}`}>
    {isRepeat ? <use href={`#${name}`} /> : <path id={name} d={path} />}
  </svg>
);

type LandscapeProps = {
  /** Cảnh thứ hai trên cùng một trang dùng lại nét vẽ của cảnh đầu, vì riêng cỏ đã nặng hơn 20 KB. */
  isRepeat?: boolean;
};

/** Dãy núi xa và ba lớp đồi. Lớp gần rơi xuống nhanh hơn lớp xa khi người xem bay lên. Có gió khi nền được chuyển động. */
export function Landscape({ isRepeat = false }: LandscapeProps) {
  const isMoving = useSkyMotion();
  const root = useRef<HTMLDivElement>(null);
  usePointerParallax(root);
  return (
    <div ref={root} aria-hidden="true" className="landscape" data-moving={isMoving || undefined}>
      <div className="horizon-glow" />
      <Mountains />
      <Fog />
      <Ridge path={FAR_RIDGE} name="ridge-far" isRepeat={isRepeat} />
      <Ridge path={MEADOW_RIDGE} name="ridge-meadow" isRepeat={isRepeat} />
      <Stargazer isWindy={isMoving} />
      <Ridge path={NEAR_HILL} name="ridge-near" isRepeat={isRepeat} />
      <Fireflies />
    </div>
  );
}
