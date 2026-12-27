import { useEffect, useState, type CSSProperties } from 'react';
import '../../styles/forest.css';
import { ForestSymbols } from './forest-symbols.tsx';
import { SceneLayers } from './scene-layers.tsx';
import type { SceneName } from './scene-kit.ts';
import { SCENES } from './scenes.ts';

/** Trang đầu tiên vẽ xong rồi mới dựng các cảnh còn lại, để mở trang không bị chậm. */
const PREPARE_AFTER_MS = 600;

type ForestEnvironmentProps = {
  /** `null` ở trang chủ, nơi đã có cảnh cây cổ thụ của riêng nó. */
  current: SceneName | null;
  /** Trang đọc dài: cảnh lùi hẳn về sau, không có gì động đậy sau chữ. */
  isQuiet: boolean;
  isMoving: boolean;
};

/**
 * Khu rừng phía sau nội dung. Cảnh nào dựng rồi thì giữ lại, chuyển trang chỉ đổi cảnh đang hiện, nên CSS
 * tự nối chuyển động kể cả khi người đọc bấm liên tiếp. Chỉ để trang trí, trình đọc màn hình bỏ qua.
 */
export function ForestEnvironment({ current, isQuiet, isMoving }: ForestEnvironmentProps) {
  const [isPrepared, setIsPrepared] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsPrepared(true);
    }, PREPARE_AFTER_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  const place = SCENES.findIndex(({ name }) => name === current);
  return (
    <div
      aria-hidden="true"
      className="forest"
      data-quiet={isQuiet || undefined}
      data-moving={isMoving || undefined}
    >
      <ForestSymbols />
      {SCENES.map((scene, index) => {
        const isActive = index === place;
        if (!isActive && !isPrepared) return null;
        return (
          <div
            key={scene.name}
            className="forest-scene"
            data-scene={scene.name}
            data-active={isActive || undefined}
            style={{ '--side': Math.sign(index - place) } as CSSProperties}
          >
            <SceneLayers scene={scene} />
          </div>
        );
      })}
      <div className="forest-veil" data-shown={current !== null || undefined} />
      <div className="forest-dim" />
      <div
        className="forest-dusk"
        data-shown={(SCENES[place]?.hasLamps && !isQuiet) || undefined}
      />
    </div>
  );
}
