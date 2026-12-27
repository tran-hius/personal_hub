import { useQuery } from '@tanstack/react-query';
import { topicsApi } from '../../services/site-api.ts';
import { topicKeys } from '../articles/article-keys.ts';

export const useTopics = () => useQuery({ queryKey: topicKeys.all, queryFn: topicsApi.list });
