import { toSlug, type AdminTopic } from '@personal-hub/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/button.tsx';
import { Field } from '../../components/field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { OptionSelect } from '../../components/option-select.tsx';
import { ImageDialog } from '../media/image-dialog.tsx';
import { useTopics } from '../topics/use-topics.ts';
import type { ArticleFields } from './article-fields.ts';
import type { ArticleForm, SetField } from './use-article-form.ts';

const MAX_TOPICS = 10;
const ARTICLE_TYPES = [
  { value: 'post', label: 'Post' },
  { value: 'project', label: 'Project' },
] as const;
const MAX_SLUG_LENGTH = 120;

type TopicChoiceProps = {
  topics: Pick<AdminTopic, 'id' | 'name'>[];
  chosen: string[];
  setField: SetField;
};

const TopicChoice = ({ topics, chosen, setField }: TopicChoiceProps) => (
  <fieldset className="grid gap-2">
    <legend className="mb-1.5 text-sm font-semibold">Topics</legend>
    {topics.length === 0 && (
      <p className="text-sm">
        No topics yet. Create them in{' '}
        <Link to="/admin/topics" className="text-link underline">
          Topics
        </Link>
        .
      </p>
    )}
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {topics.map(({ id, name }) => (
        <label key={id} className="flex min-h-8 max-w-full cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-foreground"
            checked={chosen.includes(id)}
            disabled={!chosen.includes(id) && chosen.length >= MAX_TOPICS}
            onChange={({ target }) => {
              const others = chosen.filter((other) => other !== id);
              setField('topicIds', target.checked ? [...others, id] : others);
            }}
          />
          <span className="min-w-0 wrap-anywhere">{name}</span>
        </label>
      ))}
    </div>
  </fieldset>
);

function CoverChoice({ cover, setField }: { cover: ArticleFields['cover']; setField: SetField }) {
  const [isUploading, setIsUploading] = useState(false);
  return (
    <div className="grid gap-2">
      <p className="text-sm font-semibold">Cover image</p>
      {cover && <img src={cover.url} alt={cover.alt} className="max-h-56 w-fit border" />}
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setIsUploading(true);
          }}
        >
          {cover ? 'Change image' : 'Add cover image'}
        </Button>
        {cover && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setField('cover', null);
            }}
          >
            Remove cover image
          </Button>
        )}
      </div>
      {isUploading && (
        <ImageDialog
          onClose={() => {
            setIsUploading(false);
          }}
          onChosen={(image) => {
            setField('cover', image);
            setIsUploading(false);
          }}
        />
      )}
    </div>
  );
}

type SlugFieldProps = Pick<ArticleForm, 'article' | 'fields' | 'setField'>;

function SlugField({ article, fields, setField }: SlugFieldProps) {
  // Máy chủ giữ chỗ bằng mã bài khi bài chưa có tiêu đề. Với người viết thì đó là chưa có gì.
  const isPlaceholder = fields.slug === `nhap-${article.id}`;
  return (
    <Field
      label="URL slug"
      hint={
        article.slugLocked
          ? 'This post has been published, so its slug is locked to keep shared links working.'
          : 'Created from the title when you save. Lowercase letters, numbers and hyphens only.'
      }
    >
      {(control) => (
        <Input
          {...control}
          value={isPlaceholder ? '' : fields.slug}
          placeholder={toSlug(fields.title, MAX_SLUG_LENGTH)}
          maxLength={MAX_SLUG_LENGTH}
          disabled={article.slugLocked}
          onChange={({ target }) => {
            // Xóa trống là trở lại đường dẫn tự tạo.
            setField('slug', target.value || article.slug);
          }}
        />
      )}
    </Field>
  );
}

/** Chủ đề đã bị xóa mà bài vẫn chọn thì phải hiện ra, nếu không sẽ không bỏ chọn được và không lưu được bài. */
function useTopicOptions(chosen: string[]) {
  const { data: topics = [], isSuccess, isFetching } = useTopics();
  if (!isSuccess || isFetching) return topics;
  const known = new Set(topics.map(({ id }) => id));
  const missing = chosen.filter((id) => !known.has(id));
  return [...topics, ...missing.map((id) => ({ id, name: 'Deleted topic' }))];
}

/** Các thông tin quanh bài viết: loại, đường dẫn, chủ đề, ảnh bìa. */
export function ArticleDetails({ article, fields, setField }: ArticleForm) {
  const topics = useTopicOptions(fields.topicIds);
  return (
    <div className="grid max-w-2xl gap-6">
      <Field label="Post type">
        {(control) => (
          <OptionSelect
            {...control}
            value={fields.type}
            options={ARTICLE_TYPES}
            onChange={(type) => {
              setField('type', type);
            }}
          />
        )}
      </Field>
      <SlugField article={article} fields={fields} setField={setField} />
      <TopicChoice topics={topics} chosen={fields.topicIds} setField={setField} />
      <CoverChoice cover={fields.cover} setField={setField} />
    </div>
  );
}
