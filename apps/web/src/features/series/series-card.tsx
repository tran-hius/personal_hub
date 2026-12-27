import type { AdminSeries, ArticleListItem } from '@personal-hub/shared';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/confirm-dialog.tsx';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Panel } from '../../components/panel.tsx';
import { Field } from '../../components/field.tsx';
import { OptionSelect } from '../../components/option-select.tsx';
import { messageOf } from '../../services/api-error.ts';
import { seriesApi } from '../../services/site-api.ts';
import { titleOf } from '../articles/title-of.ts';
import { EditSeriesDialog } from './edit-series-dialog.tsx';
import { SeriesArticles } from './series-articles.tsx';
import { useSeriesMutation, useSeriesUpdate } from './use-series.ts';

function DeleteSeriesDialog({ series, onClose }: { series: AdminSeries; onClose: () => void }) {
  const { mutate, isPending, error } = useSeriesMutation(seriesApi.remove);
  return (
    <ConfirmDialog
      open
      title={`Delete the series "${series.name}"?`}
      description="The posts stay. They just won't be linked together anymore."
      confirmLabel="Delete series"
      isPending={isPending}
      error={error}
      onConfirm={() => {
        mutate(series.id, { onSuccess: onClose });
      }}
      onClose={onClose}
    />
  );
}

type AddArticleProps = { options: ArticleListItem[]; isBusy: boolean; onAdd: (id: string) => void };

/** Chọn rồi mới bấm Thêm, vì đi qua danh sách bằng phím mũi tên cũng làm đổi lựa chọn. */
function AddArticle({ options, isBusy, onAdd }: AddArticleProps) {
  const [chosen, setChosen] = useState('');
  const isAvailable = options.some(({ id }) => id === chosen);
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
      <Field label="Add a post to the end">
        {(control) => (
          <OptionSelect
            {...control}
            value={isAvailable ? chosen : ''}
            placeholder={options.length === 0 ? 'No more posts to add' : 'Choose a post'}
            options={options.map((article) => ({ value: article.id, label: titleOf(article) }))}
            onChange={setChosen}
          />
        )}
      </Field>
      <Button
        variant="outline"
        disabled={!isAvailable || isBusy}
        onClick={() => {
          onAdd(chosen);
        }}
      >
        Add to series
      </Button>
    </div>
  );
}

type SeriesCardProps = {
  series: AdminSeries;
  /** Các bài chưa thuộc chuỗi nào. */
  freeArticles: ArticleListItem[];
};

export function SeriesCard({ series, freeArticles }: SeriesCardProps) {
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null);
  const { mutate, isPending, error } = useSeriesUpdate(series);
  const close = () => {
    setDialog(null);
  };
  const setArticles = (articleIds: string[]) => {
    mutate({ articleIds });
  };
  return (
    <Panel
      title={series.name}
      action={
        <div className="flex">
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Edit ${series.name}`}
            onClick={() => {
              setDialog('edit');
            }}
          >
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Delete ${series.name}`}
            onClick={() => {
              setDialog('delete');
            }}
          >
            Delete
          </Button>
        </div>
      }
    >
      <div className="grid gap-4">
        {series.description && <p className="text-muted-foreground">{series.description}</p>}
        {error && <Notice tone="error">{messageOf(error)}</Notice>}
        <SeriesArticles articles={series.articles} isBusy={isPending} onChange={setArticles} />
        <AddArticle
          options={freeArticles}
          isBusy={isPending}
          onAdd={(id) => {
            setArticles([...series.articles.map((article) => article.id), id]);
          }}
        />
      </div>
      {dialog === 'edit' && <EditSeriesDialog series={series} onClose={close} />}
      {dialog === 'delete' && <DeleteSeriesDialog series={series} onClose={close} />}
    </Panel>
  );
}
