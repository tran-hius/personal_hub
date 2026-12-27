import { useQuery } from '@tanstack/react-query';
import { articlesApi, trashApi, type ArticleFilter } from '../../services/articles-api.ts';
import { articleKeys } from './article-keys.ts';

export const useArticles = (filter: ArticleFilter) =>
  useQuery({ queryKey: articleKeys.list(filter), queryFn: () => articlesApi.list(filter) });

export const useAllArticles = () =>
  useQuery({ queryKey: articleKeys.all, queryFn: articlesApi.listAll });

/** Bài đang được đăng, lấy từ cùng bộ nhớ đệm với `useAllArticles`. */
export const usePublishedArticles = () =>
  useQuery({
    queryKey: articleKeys.all,
    queryFn: articlesApi.listAll,
    select: (articles) => articles.filter(({ status }) => status === 'published'),
  });

export const useTrash = (page: number) =>
  useQuery({ queryKey: articleKeys.trash(page), queryFn: () => trashApi.list(page) });
