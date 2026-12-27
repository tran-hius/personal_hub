import { loadSnapshot } from '../../services/snapshot.server.ts';

/** Máy chủ đọc file này để biết trang công khai đang ở phiên bản nào (mục 9 của ARCHITECTURE). */
export async function loader() {
  const { contentVersion, articleCount } = await loadSnapshot();
  return Response.json({ contentVersion, articleCount, builtAt: new Date().toISOString() });
}
