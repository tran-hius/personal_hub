import type { Reference } from '@personal-hub/shared';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { analyzeSafely } from '../markdown/analysis.ts';
import { ReferenceForm } from './reference-form.tsx';
import { REFERENCE_TYPES } from './reference-rules.ts';

type ReferenceManagerProps = {
  references: Reference[];
  content: string;
  onChange: (references: Reference[]) => void;
  onCite: (key: string) => void;
};

type RowProps = {
  reference: Reference;
  isCited: boolean;
  onCite: () => void;
  onEdit: () => void;
  onRemove: () => void;
};

const ReferenceRow = ({ reference, isCited, onCite, onEdit, onRemove }: RowProps) => (
  <li className="grid gap-2 border-b py-4 sm:grid-cols-[1fr_auto] sm:items-start">
    <div className="min-w-0">
      <p className="font-serif text-lg font-semibold wrap-anywhere">{reference.title}</p>
      <p className="text-sm text-muted-foreground">
        <code className="font-mono">[@{reference.key}]</code>, {REFERENCE_TYPES[reference.type]},{' '}
        {isCited ? 'cited' : 'not cited'}
      </p>
    </div>
    <div className="flex flex-wrap gap-1">
      <Button variant="outline" size="sm" onClick={onCite} aria-label={`Cite ${reference.title}`}>
        Cite
      </Button>
      <Button variant="ghost" size="sm" onClick={onEdit} aria-label={`Edit ${reference.title}`}>
        Edit
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={onRemove}
        aria-label={`Delete ${reference.title}`}
        disabled={isCited}
        title={
          isCited ? 'Remove its citations from the post before deleting this source' : undefined
        }
      >
        Delete
      </Button>
    </div>
  </li>
);

/** Danh sách nguồn của bài đang mở. Mọi thay đổi chỉ được lưu khi lưu bài. */
export function ReferenceManager({ references, content, onChange, onCite }: ReferenceManagerProps) {
  // Nhớ theo tên ngắn: lưu bài trong lúc đang sửa sẽ thay mọi nguồn bằng bản mới từ máy chủ.
  const [editing, setEditing] = useState<{ key: string | null } | null>(null);
  const citedKeys = useMemo(
    () => new Set(analyzeSafely(content).citations.map(({ key }) => key)),
    [content],
  );
  const editedKey = editing?.key ?? null;
  const current = references.find(({ key }) => key === editedKey) ?? null;

  const save = (reference: Reference) => {
    onChange(
      current
        ? references.map((other) => (other.key === current.key ? reference : other))
        : [...references, reference],
    );
    setEditing(null);
  };

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">
          Select Cite to insert a source where the cursor is in the post.
        </p>
        <Button
          variant="outline"
          onClick={() => {
            setEditing({ key: null });
          }}
        >
          Add source
        </Button>
      </div>
      <ul className="border-t">
        {references.map((reference) => (
          <ReferenceRow
            key={reference.key}
            reference={reference}
            isCited={citedKeys.has(reference.key)}
            onCite={() => {
              onCite(reference.key);
            }}
            onEdit={() => {
              setEditing({ key: reference.key });
            }}
            onRemove={() => {
              onChange(references.filter((other) => other !== reference));
            }}
          />
        ))}
      </ul>
      {references.length === 0 && <p>This post has no sources yet.</p>}
      {editing && (
        <ReferenceForm
          reference={current}
          otherKeys={references.map(({ key }) => key).filter((key) => key !== editedKey)}
          isKeyLocked={current !== null && citedKeys.has(current.key)}
          onSave={save}
          onClose={() => {
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}
