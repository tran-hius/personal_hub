import { Fireflies } from './fireflies.tsx';
import { FAR_RIDGE, NEAR_HILL, PINE_RIDGE } from './landscape-paths.ts';
import { Mountains } from './mountains.tsx';
import { Stargazer } from './stargazer.tsx';
import { useSkyMotion } from '../starfield/sky-motion.ts';

type RidgeProps = { path: string; className: string };

const Ridge = ({ path, className }: RidgeProps) => (
  <svg viewBox="0 0 1600 400" className={`ridge ${className}`}>
    <path d={path} />
  </svg>
);

/** Dãy núi xa và ba lớp đồi. Lớp gần rơi xuống nhanh hơn lớp xa khi người xem bay lên. Có gió khi nền được chuyển động. */
export function Landscape() {
  const isMoving = useSkyMotion();
  return (
    <div aria-hidden="true" className="landscape" data-moving={isMoving || undefined}>
      <div className="horizon-glow" />
      <Mountains />
      <Ridge path={FAR_RIDGE} className="ridge-far" />
      <Ridge path={PINE_RIDGE} className="ridge-pine" />
      <Stargazer isWindy={isMoving} />
      <Ridge path={NEAR_HILL} className="ridge-near" />
      <Fireflies />
    </div>
  );
}
