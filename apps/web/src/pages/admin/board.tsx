import { adminMeta } from '../../components/admin-meta.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { QueryState } from '../../components/query-state.tsx';
import { useAllArticles } from '../../features/articles/article-lists.ts';
import { NewArticleButton } from '../../features/articles/new-article-button.tsx';
import { Board } from '../../features/board/board.tsx';
import { useIdeas } from '../../features/ideas/use-ideas.ts';

export const meta = adminMeta('Board');

export default function BoardPage() {
  const ideas = useIdeas();
  const articles = useAllArticles();
  return (
    <>
      <PageHeader title="Board" note="From an idea to a published post.">
        <NewArticleButton />
      </PageHeader>
      <QueryState query={ideas}>
        {(allIdeas) => (
          <QueryState query={articles}>
            {(allArticles) => <Board ideas={allIdeas} articles={allArticles} />}
          </QueryState>
        )}
      </QueryState>
    </>
  );
}
