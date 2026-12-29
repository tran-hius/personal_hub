import { useEffect, useRef } from 'react';
import { cn } from '../../components/ui/cn.ts';
import { runEachFrame } from './run-each-frame.ts';
import { SkyCamera } from './sky-camera.ts';
import { StarfieldRenderer } from './starfield-renderer.ts';

type StarfieldProps = {
  isMoving: boolean;
  /** Trang chủ: sao sáng rõ và bay theo thanh cuộn. Trang khác: mờ hơn để dễ đọc chữ. */
  isImmersive: boolean;
  /** Đang chuyển trang: sao sáng lên một nhịp và trời lướt nhẹ tới, rồi trở lại như cũ. */
  isTurning: boolean;
};

/** Bầu trời sao nằm sau toàn bộ trang. Chỉ để trang trí, nên trình đọc màn hình bỏ qua. */
export function Starfield({ isMoving, isImmersive, isTurning }: StarfieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const skyRef = useRef<{ camera: SkyCamera; renderer: StarfieldRenderer } | null>(null);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    const camera = new SkyCamera();
    const renderer = new StarfieldRenderer(context, camera);
    skyRef.current = { camera, renderer };
    const observer = new ResizeObserver(() => {
      renderer.resize();
    });
    observer.observe(context.canvas);
    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const sky = skyRef.current;
    if (!sky) return;
    sky.camera.followsScroll = isImmersive;
    sky.renderer.isImmersive = isImmersive;
    // Sang trang khác thì chỗ cuộn nhảy tới chỗ mới, trời không bay theo cú nhảy đó.
    sky.camera.startAt(window.scrollY);
  }, [isImmersive]);

  useEffect(() => {
    if (isTurning) skyRef.current?.camera.glide();
  }, [isTurning]);

  useEffect(() => {
    const sky = skyRef.current;
    if (!isMoving || !sky) return;
    sky.camera.startAt(window.scrollY);
    return runEachFrame((seconds) => {
      sky.renderer.advance(seconds);
    });
  }, [isMoving]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn(
        'pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh w-full transition-opacity duration-700 print:hidden',
        !isImmersive && 'opacity-45',
        isTurning && isMoving && 'opacity-80 duration-200',
      )}
    />
  );
}
