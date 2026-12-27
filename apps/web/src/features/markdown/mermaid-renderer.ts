import type { Mermaid, MermaidConfig } from 'mermaid';

const INK = '#f4efe4';
const MUTED_INK = '#a3b5c9';
/** Sáu màu của chủ đề, đủ tối để chữ sáng trên đó đọc được. */
const SERIES = ['#1f7a5e', '#9a5222', '#28699a', '#94406a', '#7d5d12', '#64509a'];
const numbered = (prefix: string, count: number) =>
  Object.fromEntries(
    Array.from({ length: count }, (_, index) => [
      `${prefix}${index + (prefix === 'pie' ? 1 : 0)}`,
      SERIES[index % SERIES.length],
    ]),
  );
const labels = (count: number) =>
  Object.fromEntries(Array.from({ length: count }, (_, index) => [`cScaleLabel${index}`, INK]));

const THEME = {
  darkMode: true,
  background: '#011126',
  primaryColor: '#143353',
  primaryTextColor: INK,
  primaryBorderColor: '#3bc698',
  secondaryColor: '#092440',
  tertiaryColor: '#092440',
  lineColor: MUTED_INK,
  textColor: INK,
  noteBkgColor: '#3d3416',
  noteTextColor: INK,
  noteBorderColor: '#ffc65c',
  taskTextColor: INK,
  taskTextDarkColor: INK,
  taskTextOutsideColor: INK,
  taskBkgColor: '#28699a',
  activeTaskBkgColor: '#1f7a5e',
  doneTaskBkgColor: '#33485e',
  critBkgColor: '#8a3a32',
  sectionBkgColor: '#092440',
  altSectionBkgColor: '#011126',
  gridColor: '#33485e',
  todayLineColor: '#ff9a8f',
  pieTitleTextColor: INK,
  pieSectionTextColor: INK,
  pieLegendTextColor: INK,
  pieStrokeColor: '#011126',
  pieOuterStrokeColor: '#33485e',
  pieOpacity: '1',
  ...numbered('pie', 12),
  ...numbered('cScale', 12),
  ...labels(12),
};

const CONFIG: MermaidConfig = {
  startOnLoad: false,
  securityLevel: 'strict',
  htmlLabels: false,
  suppressErrorRendering: true,
  // Bộ sắp xếp mặc định khác phải tải thêm hàng trăm kB.
  layout: 'dagre',
  theme: 'base',
  // Màu của website. Sơ đồ là một ảnh riêng nên không đọc được biến màu của trang.
  themeVariables: THEME,
  // Bài viết không tự đổi được các mục này bằng `%%{init}%%` hay phần đầu của sơ đồ.
  secure: [
    'secure',
    'securityLevel',
    'startOnLoad',
    'maxTextSize',
    'maxEdges',
    'suppressErrorRendering',
    'htmlLabels',
    'flowchart',
    'layout',
    'theme',
    'themeCSS',
    'themeVariables',
    'fontFamily',
  ],
};

/** Lý do nói được cho người viết. Lỗi cú pháp của Mermaid thì quá kỹ thuật nên không hiện nguyên văn. */
export class DiagramError extends Error {
  override readonly name = 'DiagramError';
}

const TIMEOUT_MS = 15_000;

let nextId = 0;
let loading: Promise<Mermaid> | null = null;

/** Chỉ tải Mermaid khi có sơ đồ, vì nó rất nặng. */
function loadMermaid() {
  loading ??= import('mermaid').then(({ default: mermaid }) => {
    mermaid.initialize(CONFIG);
    return mermaid;
  });
  return loading;
}

/**
 * Mermaid dựng sơ đồ ngay trong trang trước khi trả về, nên ảnh hay hình nền từ nơi khác sẽ được tải thật.
 * Dấu `\\` trong phần kiểu và phần thuộc tính bị cấm luôn, vì dùng nó viết lách được các chữ dưới đây.
 */
const OUTSIDE_CONTENT = [
  /(?:url|image|image-set|src)\s*\(|@import/i,
  /@\{[^}]*(?:\bimg\b|\\)/i,
  /^\s*(?:style|classDef|linkStyle)\b.*(?:\\|\/\/)/im,
];

/** Một sơ đồ không bao giờ vẽ xong sẽ chặn mọi sơ đồ sau nó. */
async function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new DiagramError('This diagram took too long to draw, so it was stopped.'));
    }, TIMEOUT_MS);
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Vẽ sơ đồ thành địa chỉ ảnh. Trình duyệt không chạy script hay link nằm trong một ảnh SVG,
 * nên sơ đồ hiện trong bài không làm được gì.
 */
export async function renderMermaid(source: string): Promise<string> {
  if (OUTSIDE_CONTENT.some((pattern) => pattern.test(source)))
    throw new DiagramError("Diagrams can't use images from other sites.");
  const mermaid = await loadMermaid();
  const id = `so-do-${nextId++}`;
  const { svg } = await withTimeout(mermaid.render(id, source)).finally(() => {
    // Mermaid để lại phần đang vẽ dở ở cuối trang khi gặp lỗi.
    document.getElementById(`d${id}`)?.remove();
  });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(withFixedSize(svg))}`;
}

/** Ảnh SVG không có kích thước riêng thì trình duyệt phóng to hết khung, nên lấy từ `viewBox`. */
function withFixedSize(svg: string): string {
  const [, width, height] = /viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/.exec(svg) ?? [];
  if (!width || !height) return svg;
  // Bỏ kích thước cũ trước, vì một thuộc tính ghi hai lần làm cả ảnh bị hỏng.
  return svg.replace(/^<svg[^>]*>/, (tag) =>
    tag
      .replace(/ (?:width|height)="[^"]*"/g, '')
      .replace('<svg', `<svg width="${width}" height="${height}"`),
  );
}
