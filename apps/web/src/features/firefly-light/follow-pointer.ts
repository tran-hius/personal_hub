import { runEachFrame } from '../starfield/run-each-frame.ts';
import { FireflySwarm } from './firefly-swarm.ts';

const place = ({ x, y }: { x: number; y: number }) => {
  const pixels = (value: number) => `${Number(value.toFixed(1))}px`;
  return `translate3d(${pixels(x)}, ${pixels(y)}, 0)`;
};

/** Phần tử đầu tiên trong `layer` là quầng sáng, các phần tử sau là từng con đom đóm. */
function paint(layer: HTMLElement, { lamp, flies, level, isGone }: FireflySwarm): void {
  layer.style.opacity = isGone ? '0' : level.toFixed(3);
  const [glow, ...lights] = layer.querySelectorAll<HTMLElement>(':scope > *');
  if (glow) glow.style.transform = place(lamp);
  lights.forEach((light, index) => {
    const firefly = flies[index];
    if (!firefly) return;
    light.style.transform = `${place(firefly)} scale(${firefly.habit.size.toFixed(2)})`;
    light.style.opacity = firefly.brightness.toFixed(3);
  });
}

/**
 * Cho đèn trong `layer` đi theo chuột hoặc bút. Trả về hàm để dừng.
 * Chỉ vẽ khi đèn đang sáng, chuột rời trang là một lúc sau máy được nghỉ.
 */
export function followPointer(layer: HTMLElement, count: number): () => void {
  const swarm = new FireflySwarm(count);
  let stop: (() => void) | null = null;
  const rest = () => {
    stop?.();
    stop = null;
  };
  const onMove = ({ pointerType, clientX, clientY }: PointerEvent) => {
    // Ngón tay che mất đúng chỗ đang chạm, nên điện thoại không có đèn.
    if (pointerType === 'touch') return;
    swarm.callTo({ x: clientX, y: clientY });
    stop ??= runEachFrame((seconds) => {
      swarm.advance(seconds);
      paint(layer, swarm);
      if (swarm.isGone) rest();
    });
  };
  const onLeave = () => {
    swarm.dismiss();
  };
  // Chuột đi vào khung video thì trang không còn nhận được đường đi của nó, coi như đã rời trang.
  const onEnter = ({ target }: PointerEvent) => {
    if (target instanceof HTMLIFrameElement) swarm.dismiss();
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerover', onEnter, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  return () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerover', onEnter);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    rest();
  };
}
