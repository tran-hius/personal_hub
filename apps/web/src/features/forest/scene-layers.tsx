import type { Scene, SceneItem, SceneLayer } from './scene-kit.ts';

const VIEW = { left: 'xMinYMax slice', center: 'xMidYMax slice', right: 'xMaxYMax slice' };

function Item({ item }: { item: SceneItem }) {
  if ('path' in item) {
    // Lối mòn tan dần vào sương ở phía xa.
    const fill = item.tone === 'trail' ? 'url(#trail-fade)' : undefined;
    return <path className={`tone-${item.tone}`} fill={fill} d={item.path} />;
  }
  const { use, x, y, size, stretch = 1, tone } = item;
  return (
    <use
      href={`#${use}`}
      className={tone ? `tone-${tone}` : use}
      transform={`translate(${x} ${y}) scale(${size * stretch} ${size})`}
    />
  );
}

const Layer = ({ layer: { depth, anchor, items } }: { layer: SceneLayer }) => (
  <svg
    viewBox="0 0 1600 900"
    preserveAspectRatio={VIEW[anchor]}
    className={`scene-layer scene-${depth} anchor-${anchor}`}
  >
    {items.map((item, index) => (
      <Item key={index} item={item} />
    ))}
  </svg>
);

/** Các lớp của một địa điểm, từ xa tới gần, rồi tới đom đóm. */
export const SceneLayers = ({ scene }: { scene: Scene }) => (
  <>
    {scene.layers.map((layer, index) => (
      <Layer key={index} layer={layer} />
    ))}
    {scene.fireflies.map(([left, top, seconds]) => (
      <span
        key={left}
        className="forest-firefly"
        style={{ left: `${left}%`, top: `${top}%`, animationDuration: `${seconds}s` }}
      />
    ))}
  </>
);
