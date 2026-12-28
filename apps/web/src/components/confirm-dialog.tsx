import type { ReactNode } from 'react';
import { messageOf } from '../services/api-error.ts';
import { Notice } from './notice.tsx';
import { Button } from './ui/button.tsx';
import { Modal, ModalActions } from './modal.tsx';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  /** Việc không lấy lại được hoặc làm mất gì đó thì nút màu đỏ. */
  isDangerous?: boolean;
  isPending: boolean;
  error: unknown;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog(props: ConfirmDialogProps) {
  const { open, title, description, confirmLabel, isPending, error, onConfirm, onClose } = props;
  const { isDangerous = true } = props;
  return (
    <Modal
      open={open}
      // Đã gửi đi thì không hủy được nữa, nên không để người dùng tưởng là đã hủy.
      onClose={isPending ? undefined : onClose}
      title={title}
      description={description}
    >
      {error ? <Notice tone="error">{messageOf(error)}</Notice> : null}
      <ModalActions>
        <Button variant="outline" disabled={isPending} onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={isDangerous ? 'destructive' : 'default'}
          disabled={isPending}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </ModalActions>
    </Modal>
  );
}
