import { useId } from 'react';
import { OptionSelect } from '../../components/option-select.tsx';
import type { ArticleFilter } from '../../services/articles-api.ts';
import { useTopics } from '../topics/use-topics.ts';

type Option = { value: string; label: string };
type FilterSelectProps = {
  label: string;
  value: string | undefined;
  options: Option[];
  onChange: (value: string) => void;
};

function FilterSelect({ label, value = '', options, onChange }: FilterSelectProps) {
  const id = useId();
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        {label}
      </label>
      <OptionSelect
        id={id}
        value={value}
        options={[{ value: '', label: 'All' }, ...options]}
        className="min-w-36"
        onChange={onChange}
      />
    </div>
  );
}

const STATUSES = [
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
];
const TYPES = [
  { value: 'post', label: 'Post' },
  { value: 'project', label: 'Project' },
];

type ArticleFiltersProps = {
  filter: ArticleFilter;
  onChange: (name: 'status' | 'type' | 'topicId', value: string) => void;
};

export function ArticleFilters({ filter, onChange }: ArticleFiltersProps) {
  const { data: topics = [] } = useTopics();
  const selects = [
    { name: 'status', label: 'Status', options: STATUSES },
    { name: 'type', label: 'Type', options: TYPES },
    {
      name: 'topicId',
      label: 'Topic',
      options: topics.map(({ id, name }) => ({ value: id, label: name })),
    },
  ] as const;
  return (
    <div className="mb-4 flex flex-wrap gap-4">
      {selects.map(({ name, label, options }) => (
        <FilterSelect
          key={name}
          label={label}
          value={filter[name]}
          options={[...options]}
          onChange={(value) => {
            onChange(name, value);
          }}
        />
      ))}
    </div>
  );
}
