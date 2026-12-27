import { plural } from '../../components/plural.ts';
import { Link } from 'react-router';
import type { SeriesSummary } from './site-data.server.ts';
import { sitePaths } from './site-paths.ts';

/** Các chuỗi bài, mỗi chuỗi kèm lời giới thiệu và số phần. */
export const SeriesLinks = ({ series }: { series: SeriesSummary[] }) => (
  <ul>
    {series.map(({ slug, name, description, articleCount }) => (
      <li key={slug} className="border-b py-4 first:pt-1 last:border-b-0 last:pb-1">
        <Link to={sitePaths.oneSeries(slug)} className="group grid grid-cols-1 gap-1">
          <span className="font-serif text-lg font-semibold wrap-anywhere group-hover:underline">
            {name}
          </span>
          {description && (
            <span className="wrap-anywhere text-muted-foreground">{description}</span>
          )}
          <span className="text-sm text-muted-foreground">{plural(articleCount, 'part')}</span>
        </Link>
      </li>
    ))}
  </ul>
);
