import type { Blocker } from 'react-router';
import { Button } from '../../components/ui/button.tsx';
import { Modal, ModalActions } from '../../components/modal.tsx';

/** Thiết lập không có bản lưu tạm trong trình duyệt, nên phải nói rõ là sẽ mất. */
export function LeaveDialog({ blocker }: { blocker: Blocker }) {
  if (blocker.state !== 'blocked') return null;
  const { proceed, reset } = blocker;
  return (
    <Modal
      open
      onClose={reset}
      title="Leave with unsaved changes?"
      description="Unsaved changes on this page will be lost."
    >
      <ModalActions>
        <Button variant="outline" onClick={proceed}>
          Discard unsaved changes
        </Button>
        <Button onClick={reset}>Stay</Button>
      </ModalActions>
    </Modal>
  );
}
