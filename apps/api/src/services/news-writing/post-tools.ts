import { idSchema } from '@personal-hub/shared';
import { z } from 'zod';
import type { ArticleService } from '../article.service.ts';
import type { PublicContentService } from '../public-content.service.ts';
import { defineTool, type WritingTool } from './writing-tool.ts';

const LIST_SIZE = 50;

const listPosts = (articles: ArticleService) =>
  defineTool({
    name: 'list_posts',
    description:
      'List the most recently edited posts and projects of this site, drafts included. Use it to avoid writing the same topic twice or to find a post.',
    input: z.strictObject({}),
    label: () => 'Looking at your posts',
    run: async () => {
      const { items, total } = await articles.list({ page: 1, pageSize: LIST_SIZE });
      const posts = items.map(({ id, title, slug, type, status, topics }) => ({
        id,
        title,
        slug,
        type,
        status,
        topics: topics.map(({ name }) => name),
      }));
      return { output: { total, posts } };
    },
  });

const readPost = (articles: ArticleService, published: PublicContentService) =>
  defineTool({
    name: 'read_post',
    description: 'Read one post of this site by its id or slug, exactly as it was last saved.',
    input: z.strictObject({ post: z.string().min(1).max(120) }),
    label: () => 'Reading one of your posts',
    run: async ({ post }) => {
      const isId = idSchema.safeParse(post).success;
      const found = isId ? await articles.get(post) : await published.getArticle(post);
      const { title, excerpt, content, references } = found;
      return { output: { title, excerpt, content, references } };
    },
  });

export const postTools = (
  articles: ArticleService,
  published: PublicContentService,
): WritingTool[] => [listPosts(articles), readPost(articles, published)];
