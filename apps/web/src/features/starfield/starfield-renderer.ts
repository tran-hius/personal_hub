import { ShootingStars, type StreakLine } from './shooting-stars.ts';
import type { SkyCamera } from './sky-camera.ts';
import { createStars, depthOf, projectStar, type Star, type StarPoint, type View } from './star.ts';

/** Một ngôi sao cho mỗi chừng này pixel vuông. Khoảng một phần ba số sao nằm trong khung nhìn. */
const AREA_PER_STAR = 1000;
const MAX_STARS = 1800;
/** Vệt sáng dài nhất khi cuộn nhanh, tính theo độ sâu. */
const MAX_TRAIL = 0.03;
const TONE_VARIABLES = ['--foreground', '--muted-foreground', '--link'];

type Stroke = { head: StarPoint; tail: StarPoint; color: string; alpha: number };

function strokeStar(context: CanvasRenderingContext2D, { head, tail, color, alpha }: Stroke): void {
  context.globalAlpha = alpha;
  context.strokeStyle = color;
  context.lineWidth = head.radius * 2;
  context.beginPath();
  context.moveTo(head.x, head.y);
  // Đoạn thẳng dài bằng 0 thì trình duyệt không vẽ gì, nên luôn chừa một chút để ra dấu chấm.
  context.lineTo(tail.x + 0.05, tail.y);
  context.stroke();
}

/** Vệt sao băng: đầu sáng, đuôi tan dần nhờ gradient dọc theo đường bay. */
function strokeStreak(context: CanvasRenderingContext2D, line: StreakLine, color: string): void {
  const { head, tail, alpha } = line;
  const fade = context.createLinearGradient(head.x, head.y, tail.x, tail.y);
  fade.addColorStop(0, color);
  fade.addColorStop(1, 'transparent');
  context.globalAlpha = alpha;
  context.strokeStyle = fade;
  context.lineWidth = 1.6;
  context.beginPath();
  context.moveTo(head.x, head.y);
  context.lineTo(tail.x, tail.y);
  context.stroke();
}

/** Vẽ bầu trời sao nhìn từ `camera` lên một canvas. Bay nhanh thì sao kéo thành vệt. */
export class StarfieldRenderer {
  readonly #context: CanvasRenderingContext2D;
  readonly #camera: SkyCamera;
  readonly #colors: string[];
  readonly #shooting = new ShootingStars();
  /** Chỉ trang chủ có sao băng, để trang đọc không rối mắt. */
  isImmersive = false;
  #view: View = { width: 0, height: 0 };
  #stars: Star[] = [];
  #seconds = 0;

  constructor(context: CanvasRenderingContext2D, camera: SkyCamera) {
    this.#context = context;
    this.#camera = camera;
    const styles = getComputedStyle(context.canvas);
    this.#colors = TONE_VARIABLES.map((name) => styles.getPropertyValue(name));
  }

  /** Chỉnh canvas theo kích thước đang hiện, rồi vẽ lại một lần. */
  resize(): void {
    const { canvas } = this.#context;
    const { clientWidth: width, clientHeight: height } = canvas;
    const density = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    this.#context.setTransform(density, 0, 0, density, 0, 0);
    this.#context.lineCap = 'round';
    this.#view = { width, height };
    const wanted = Math.min(MAX_STARS, Math.round((width * height) / AREA_PER_STAR));
    if (wanted > this.#stars.length) this.#stars.push(...createStars(wanted - this.#stars.length));
    this.#draw(0);
  }

  advance(seconds: number): void {
    this.#seconds += seconds;
    this.#draw(this.#camera.advance(seconds, window.scrollY, this.#view.height));
    this.#drawShooting(seconds);
  }

  /** Sao băng nằm trên các ngôi sao, chỉ ở trang chủ. */
  #drawShooting(seconds: number): void {
    if (!this.isImmersive) {
      this.#shooting.clear();
      return;
    }
    this.#shooting.advance(seconds, this.#view);
    for (const line of this.#shooting.lines) {
      strokeStreak(this.#context, line, this.#colors[0] ?? '');
    }
  }

  #draw(flown: number): void {
    const { width, height } = this.#view;
    this.#context.clearRect(0, 0, width, height);
    const trail = Math.max(-MAX_TRAIL, Math.min(MAX_TRAIL, flown * 2));
    for (const star of this.#stars) {
      const depth = depthOf(star, this.#camera.position);
      const head = projectStar(star, depth, this.#view);
      if (head.x < 0 || head.y < 0 || head.x > width || head.y > height) continue;
      const tail = projectStar(star, depth + trail, this.#view);
      const twinkle = 0.72 + 0.28 * Math.sin(this.#seconds * 1.1 + star.phase);
      const color = this.#colors[star.tone] ?? '';
      strokeStar(this.#context, { head, tail, color, alpha: head.alpha * twinkle });
    }
  }
}
