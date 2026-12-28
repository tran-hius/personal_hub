import { useEffect, useRef } from 'react';
import '../../styles/firefly-light.css';
import { followPointer } from './follow-pointer.ts';

const COUNT = 9;

type FireflyLightProps = {
  isMoving: boolean;
  /** Trang đọc dài: chỉ giữ quầng sáng rất nhẹ, không có gì bay qua chữ. */
  isQuiet: boolean;
};

/** Ngọn đèn ấm đi theo con trỏ, có đom đóm bay quanh. Chỉ để trang trí, trình đọc màn hình bỏ qua. */
export function FireflyLight({ isMoving, isQuiet }: FireflyLightProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isMoving && layerRef.current) return followPointer(layerRef.current, COUNT);
    return undefined;
  }, [isMoving]);
  if (!isMoving) return null;
  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="firefly-light"
      data-quiet={isQuiet || undefined}
    >
      <span className="lamp-glow" />
      {!isQuiet &&
        Array.from({ length: COUNT }, (_, index) => <span key={index} className="lamp-firefly" />)}
    </div>
  );
}
