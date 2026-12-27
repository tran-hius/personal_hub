import { NewNameForm } from '../../components/new-name-form.tsx';
import { topicsApi } from '../../services/site-api.ts';
import { useTopicMutation } from './use-topic-mutation.ts';

export const NewTopicForm = () => (
  <div className="mb-6">
    <NewNameForm label="New topic" maxLength={60} creation={useTopicMutation(topicsApi.create)} />
  </div>
);
