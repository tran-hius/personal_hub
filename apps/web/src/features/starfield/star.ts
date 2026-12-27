/** Một ngôi sao trong khoảng không trước mắt người xem. `x`, `y` từ -1 tới 1, `z` từ 0 (sát mắt) tới 1. */
export type Star = {
  x: number;
  y: number;
  z: number;
  /** Bán kính lúc ở xa nhất, tính bằng pixel. */
  radius: number;
  /** Nhịp lấp lánh riêng, để các sao không cùng sáng cùng tối. */
  phase: number;
  /** Vị trí trong bảng màu. */
  tone: number;
};
export type View = { width: number; height: number };
export type StarPoint = { x: number; y: number; radius: number; alpha: number };

/** Sao sát mắt hơn mức này phóng to rất nhanh, nên cho mờ dần thay vì vụt qua. */
const NEAR = 0.12;
const FADE_IN = 0.25;
/** Chín phần mười sao màu trắng ngà, số còn lại chia cho hai màu kia. */
const TONES = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2];

export const createStars = (count: number, random: () => number = Math.random): Star[] =>
  Array.from({ length: count }, () => ({
    x: random() * 2 - 1,
    y: random() * 2 - 1,
    z: random(),
    radius: 0.4 + random() ** 4 * 1.1,
    phase: random() * Math.PI * 2,
    tone: TONES[Math.floor(random() * TONES.length)] ?? 0,
  }));

/** Đi quá ngôi sao nào thì sao đó quay lại ở phía xa, nên bầu trời không bao giờ hết. */
export function depthOf(star: Star, camera: number): number {
  const depth = (star.z - camera) % 1;
  return depth < 0 ? depth + 1 : depth;
}

/** Vị trí trên màn hình của ngôi sao ở độ sâu `depth`. */
export function projectStar(star: Star, depth: number, { width, height }: View): StarPoint {
  const z = Math.max(depth, 0.01);
  const reach = Math.max(width, height) / 2;
  return {
    x: width / 2 + (star.x / z) * reach,
    y: height / 2 + (star.y / z) * reach,
    radius: star.radius * (1 + (1 - z) * 1.4),
    alpha: Math.min(1, (1 - z) / FADE_IN, z / NEAR),
  };
}
