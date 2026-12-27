const VIDEO_ID = /^[\w-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'www.youtube-nocookie.com',
]);
/** `/shorts/ma-video`, `/live/ma-video`, `/embed/ma-video`. */
const VIDEO_PATH = /^\/(?:shorts|live|embed)\/([^/]+)\/?$/;

function candidateId({ hostname, pathname, searchParams }: URL): string | null {
  if (hostname === 'youtu.be') return pathname.slice(1).replace(/\/$/, '');
  if (!YOUTUBE_HOSTS.has(hostname)) return null;
  if (pathname === '/watch') return searchParams.get('v');
  return VIDEO_PATH.exec(pathname)?.[1] ?? null;
}

/** Mã video của link YouTube, hoặc `null`. Chỉ tin tên miền đúng hẳn, nên link giả dạng không qua được. */
export function youtubeVideoId(url: string): string | null {
  if (!URL.canParse(url)) return null;
  const parsed = new URL(url);
  const isPlainWebUrl =
    /^https?:$/.test(parsed.protocol) && !parsed.port && !parsed.username && !parsed.password;
  const id = isPlainWebUrl ? candidateId(parsed) : null;
  return id !== null && VIDEO_ID.test(id) ? id : null;
}
