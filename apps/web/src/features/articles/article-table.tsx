import type { ArticleListItem } from '@personal-hub/shared';
import { useTopics } from '../topics/use-topics.ts';
import { topicColors } from '../topics/topic-colors.ts';
import { ArticleRow } from './article-row.tsx';

/** Trên điện thoại chỉ còn cột tên bài, các thông tin khác dồn xuống dưới tên. */
export function ArticleTable({ articles }: { articles: ArticleListItem[] }) {
  const { data: topics = [] } = useTopics();
  const colors = topicColors(topics.map(({ id }) => id));
  return (
    <table className="w-full text-left">
      <thead className="text-sm text-muted-foreground max-md:sr-only">
        <tr className="border-b">
          <th className="pb-3 font-normal">Post</th>
          <th className="pb-3 font-normal">Status</th>
          <th className="pb-3 font-normal">Topics</th>
          <th className="pb-3 font-normal">Edited</th>
          <th className="w-12">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {articles.map((article) => (
          <ArticleRow key={article.id} article={article} colors={colors} />
        ))}
      </tbody>
    </table>
  );
}
