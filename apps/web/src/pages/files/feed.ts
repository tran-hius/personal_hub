import { feedOf } from '../../features/site/feed.server.ts';
import { loadSnapshot } from '../../services/snapshot.server.ts';

export const loader = async () =>
  new Response(feedOf(await loadSnapshot()), { headers: { 'Content-Type': 'application/xml' } });
