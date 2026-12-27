export type SceneName = 'posts' | 'projects' | 'topics' | 'series' | 'about';
type ShapeName =
  | 'pine-tall'
  | 'pine-wide'
  | 'pine-slim'
  | 'trunk'
  | 'round-tree'
  | 'birch'
  | 'bush'
  | 'fern'
  | 'grass'
  | 'lantern'
  | 'mountains'
  | 'workshop'
  | 'glow-warm'
  | 'glow-cool'
  | 'mist';
/** Càng xa thì màu càng ngả về màu trời. */
type Tone = 'mist' | 'haze' | 'far' | 'middle' | 'near' | 'trail';
type Placed = { use: ShapeName; x: number; y: number; size: number; stretch?: number; tone?: Tone };
type Drawn = { path: string; tone: Tone };
export type SceneItem = Placed | Drawn;
/** `depth` quyết định lớp lướt nhanh hay chậm. `anchor` là mép được giữ lại khi màn hình hẹp. */
export type SceneLayer = {
  depth: 'far' | 'middle' | 'near';
  anchor: 'left' | 'center' | 'right';
  items: SceneItem[];
};
/** Đom đóm: vị trí theo phần trăm khung nhìn, và nhịp sáng riêng. */
export type Firefly = [left: number, top: number, seconds: number];
export type Scene = {
  name: SceneName;
  layers: SceneLayer[];
  fireflies: Firefly[];
  /** Có đèn hay giấy sáng màu ở chỗ chữ có thể đi qua, nên trang dài phải làm tối cảnh. */
  hasLamps?: true;
};

/** Đặt nhiều hình cùng loại. Số cuối là co giãn bề ngang, số âm thì lật. */
export const put = (
  tone: Tone,
  use: ShapeName,
  spots: [x: number, y: number, size: number, stretch?: number][],
) => spots.map(([x, y, size, stretch = 1]): Placed => ({ use, x, y, size, stretch, tone }));

type TreeLine = {
  from: number;
  to: number;
  count: number;
  /** Chân cây và cỡ cây, xê dịch ngẫu nhiên quanh hai số này. */
  y: number;
  size: number;
  /** Cùng số thì rừng luôn mọc y như cũ, nên trang tạo sẵn và trình duyệt vẽ giống nhau. */
  seed: number;
};

/** Trồng một hàng cây lộn xộn tự nhiên, xen kẽ các loại trong `shapes`. */
export function treeLine(
  tone: Tone,
  shapes: ShapeName[],
  { from, to, count, y, size, seed }: TreeLine,
): Placed[] {
  let state = seed;
  const spread = (range: number) => {
    state = (state * 16807) % 2147483647;
    return (state / 2147483647 - 0.5) * 2 * range;
  };
  const gap = (to - from) / Math.max(1, count - 1);
  return Array.from({ length: count }, (_, index) => ({
    use: shapes.at(index % shapes.length) ?? 'pine-slim',
    x: Math.round(from + index * gap + spread(gap * 0.36)),
    y: Math.round(y + spread(7)),
    size: Number((size * (1 + spread(0.24))).toFixed(2)),
    stretch: spread(1) > 0 ? 1 : -1,
    tone,
  }));
}

type GlowSize = { size: number; stretch?: number };

export const glow = (
  use: 'glow-warm' | 'glow-cool' | 'mist',
  [x, y]: [x: number, y: number],
  { size, stretch = 1 }: GlowSize,
): Placed => ({ use, x, y, size, stretch });
