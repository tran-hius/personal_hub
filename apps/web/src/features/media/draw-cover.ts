import { SITE_NAME } from '@personal-hub/shared';
import { FAR_RIDGE, NEAR_HILL, MEADOW_RIDGE } from '../home/landscape-paths.ts';
import { SIDE_PEAKS, TALL_PEAK } from '../home/mountain-paths.ts';
import { fitTitle } from './fit-title.ts';

/** Tỉ lệ mà Facebook, Zalo, LinkedIn cùng hiện đủ. */
const [WIDTH, HEIGHT] = [1200, 630];
const MARGIN = 80;
const FONT = '"Source Serif 4 Variable", Georgia, serif';
const INK = '#f4efe4';
const STAR_COUNT = 90;

/** Cùng tiêu đề thì cùng bầu trời, còn bài khác thì trời khác. */
function randomFrom(text: string): () => number {
  let seed = [...text].reduce((sum, character) => (sum * 31 + character.charCodeAt(0)) | 0, 7);
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 2 ** 32;
  };
}

function paintSky(context: CanvasRenderingContext2D, random: () => number): void {
  const sky = context.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#011126');
  sky.addColorStop(1, '#123a63');
  context.fillStyle = sky;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = context.createRadialGradient(900, 470, 0, 900, 470, 520);
  glow.addColorStop(0, '#2a628f');
  glow.addColorStop(1, 'transparent');
  context.fillStyle = glow;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = INK;
  for (let index = 0; index < STAR_COUNT; index++) {
    context.globalAlpha = 0.2 + random() * 0.6;
    context.beginPath();
    context.arc(random() * WIDTH, random() * 400, 0.6 + random() * 1.2, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
}

/** Cùng dãy núi với trang chủ, xa trước gần sau. Các đường vẽ nằm trong khung 1600 x 400. */
function paintForest(context: CanvasRenderingContext2D): void {
  const layers: [path: string, color: string, lift: number][] = [
    [TALL_PEAK, '#134064', 55],
    [SIDE_PEAKS, '#0f3251', 55],
    [FAR_RIDGE, '#0d2947', 55],
    [MEADOW_RIDGE, '#061b34', 15],
    [NEAR_HILL, '#010b1a', 0],
  ];
  for (const [path, color, lift] of layers) {
    context.save();
    context.translate(-120, HEIGHT - 300 - lift);
    context.scale(0.825, 0.825);
    context.fillStyle = color;
    context.fill(new Path2D(path));
    context.restore();
  }
}

function paintText(context: CanvasRenderingContext2D, title: string): void {
  const measure = (text: string, size: number) => {
    context.font = `600 ${size}px ${FONT}`;
    return context.measureText(text).width;
  };
  const { size, lines } = fitTitle(title, { width: WIDTH - 2 * MARGIN, maxLines: 4, measure });
  context.fillStyle = INK;
  context.textBaseline = 'top';
  context.font = `600 ${size}px ${FONT}`;
  for (const [index, line] of lines.entries())
    context.fillText(line, MARGIN, MARGIN + index * size * 1.18);
  context.font = `600 30px ${FONT}`;
  context.textBaseline = 'alphabetic';
  context.fillText(SITE_NAME, MARGIN, HEIGHT - 44);
}

/** Vẽ ảnh bìa 1200 x 630 từ tiêu đề, ngay trong trình duyệt, để link chia sẻ có ảnh riêng. */
export async function drawCover(title: string): Promise<File> {
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT });
  const context = canvas.getContext('2d');
  if (!context) throw new Error("This browser can't draw images. Upload a cover instead.");
  // Truyền cả tiêu đề, để trình duyệt tải đúng phần phông có dấu tiếng Việt.
  await document.fonts.load(`600 72px ${FONT}`, title + SITE_NAME).catch(() => []);
  paintSky(context, randomFrom(title));
  paintForest(context);
  paintText(context, title);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', 0.92);
  });
  if (!blob) throw new Error("This browser can't save the image. Upload a cover instead.");
  return new File([blob], 'cover.jpg', { type: 'image/jpeg' });
}
