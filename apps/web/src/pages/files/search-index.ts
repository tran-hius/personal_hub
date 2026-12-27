import { toSearchEntries } from '../../features/search/search-entries.server.ts';
import { rememberByInput } from '../../services/remember.ts';
import { loadSnapshot } from '../../services/snapshot.server.ts';

const entriesOf = rememberByInput(toSearchEntries);

export const loader = async () => Response.json(entriesOf((await loadSnapshot()).articles));
