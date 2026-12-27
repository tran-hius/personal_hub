import type { Media } from '@personal-hub/shared';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { ModalActions } from '../../components/modal.tsx';
import { Field } from '../../components/field.tsx';
import { Input } from '../../components/ui/input.tsx';
import { messageOf } from '../../services/api-error.ts';
import { uploadImage } from '../../services/media-api.ts';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BYTES = 10 * 1024 * 1024;

function problemWith(file: File | undefined): string | null {
  if (!file) return 'Choose an image.';
  if (!ACCEPTED_TYPES.includes(file.type))
    return 'Only JPEG, PNG, WebP or GIF images are accepted.';
  return file.size > MAX_BYTES ? 'The image is too large. The limit is 10 MB.' : null;
}

/** Tải một ảnh mới lên. */
export function UploadForm({ onUploaded }: { onUploaded: (image: Media) => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const { mutate, isPending, error } = useMutation({
    mutationFn: ({ file, alt }: { file: File; alt: string }) => uploadImage(file, alt),
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const file = form.querySelector<HTMLInputElement>('input[type=file]')?.files?.[0];
    const alt = form.querySelector<HTMLInputElement>('input[name=alt]')?.value.trim() ?? '';
    const found = problemWith(file);
    setProblem(found);
    // Truyền ở đây thì đóng hộp thoại giữa chừng là bỏ kết quả, ảnh không tự chèn vào bài.
    if (file && !found) mutate({ file, alt }, { onSuccess: onUploaded });
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field label="Image" hint="JPEG, PNG, WebP or GIF, up to 10 MB." error={problem}>
        {(control) => (
          <Input {...control} type="file" accept={ACCEPTED_TYPES.join()} className="py-1.5" />
        )}
      </Field>
      <Field
        label="Image description"
        hint="For people who can't see the image. It can't be changed after uploading."
      >
        {(control) => <Input {...control} name="alt" maxLength={300} />}
      </Field>
      {error && <Notice tone="error">{messageOf(error)}</Notice>}
      <ModalActions>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Uploading...' : 'Upload'}
        </Button>
      </ModalActions>
    </form>
  );
}
