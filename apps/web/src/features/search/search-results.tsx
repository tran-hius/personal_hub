import { plural } from '../../components/plural.ts';
import { Link } from 'react-router';
import { sitePaths } from '../site/site-paths.ts';
import type { SearchResult } from './search-articles.ts';

const ResultItem = ({ result: { entry, snippet } }: { result: SearchResult }) => (
  <li className="border-b py-5 last:border-b-0">
    <Link
      to={sitePaths.article(entry.slug)}
      prefetch="intent"
      className="group grid grid-cols-1 gap-1.5"
    >
      <span className="font-serif text-xl font-semibold wrap-anywhere group-hover:underline">
        {entry.title}
      </span>
      <span className="wrap-anywhere text-muted-foreground">
        {snippet.map(({ text, isMatch }, index) =>
          isMatch ? (
            <mark key={index} className="bg-transparent font-semibold text-link">
              {text}
            </mark>
          ) : (
            text
          ),
        )}
      </span>
    </Link>
  </li>
);

/** Số kết quả được đọc lên cho người dùng trình đọc màn hình mỗi khi danh sách đổi. */
export const SearchResults = ({ results }: { results: SearchResult[] }) => (
  <>
    <p role="status" className="text-sm text-muted-foreground">
      {results.length === 0
        ? 'No posts match. Try fewer or different words.'
        : `${plural(results.length, 'post')} found`}
    </p>
    <ul>
      {results.map((result) => (
        <ResultItem key={result.entry.slug} result={result} />
      ))}
    </ul>
  </>
);
