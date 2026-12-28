import { Link } from 'react-router';
import { cn } from '../../components/ui/cn.ts';
import { ArticleMeta } from '../site/article-meta.tsx';
import { CoverImage } from '../site/cover-image.tsx';
import type { ArticleCardData } from '../site/site-data.server.ts';
import { sitePaths } from '../site/site-paths.ts';
import { HomeSection } from './home-section.tsx';

/** Bài chủ trang tâm đắc nhất, tức là bài đang ghim. Có ảnh bìa thì ảnh chiếm nửa hàng. */
export const FeaturedPost = ({ article }: { article: ArticleCardData }) => (
  <HomeSection title="Featured">
    <article
      className={cn(
        'group relative grid grid-cols-1 items-center gap-6 border-t pt-8',
        article.cover && 'lg:grid-cols-[7fr_5fr] lg:gap-12',
      )}
    >
      {article.cover && (
        <CoverImage
          cover={article.cover}
          width={660}
          className="aspect-video h-auto w-full rounded-xl"
        />
      )}
      <div className="grid gap-4">
        <h3 className="text-3xl leading-tight text-balance wrap-anywhere sm:text-4xl sm:leading-[1.15]">
          <Link
            to={sitePaths.article(article.slug)}
            prefetch="intent"
            className="transition-colors duration-200 group-hover:text-link after:absolute after:inset-0"
          >
            {article.title}
          </Link>
        </h3>
        <p className="max-w-[60ch] text-lg wrap-anywhere text-muted-foreground">
          {article.excerpt}
        </p>
        <ArticleMeta article={article} />
      </div>
    </article>
  </HomeSection>
);
