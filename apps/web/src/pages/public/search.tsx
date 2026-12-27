import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { searchArticles } from '../../features/search/search-articles.ts';
import { SearchBox } from '../../features/search/search-box.tsx';
import { SearchResults } from '../../features/search/search-results.tsx';
import { useSearchIndex } from '../../features/search/use-search-index.ts';
import { pageMeta } from '../../features/site/page-meta.ts';
import { PageTitle } from '../../features/site/page-title.tsx';
import { sitePaths } from '../../features/site/site-paths.ts';

export const meta = () => [
  ...pageMeta({
    path: sitePaths.search,
    title: 'Search posts',
    description: 'Search the titles and content of every post.',
  }),
  { name: 'robots', content: 'noindex' },
];

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const { index, hasFailed, retry } = useSearchIndex();
  const typed = params.get('q') ?? '';
  const search = useCallback(
    (value: string) => {
      setParams(value ? { q: value } : {}, { replace: true, preventScrollReset: true });
    },
    [setParams],
  );
  return (
    <div className="max-w-4xl">
      <PageTitle title="Search posts" />
      <SearchBox typed={typed} onType={search} />
      {hasFailed && (
        <Notice tone="error" className="grid justify-items-start gap-2">
          <p>Couldn't load the posts.</p>
          <Button variant="outline" size="sm" onClick={retry}>
            Try again
          </Button>
        </Notice>
      )}
      {typed.trim() !== '' && index && <SearchResults results={searchArticles(index, typed)} />}
    </div>
  );
}
