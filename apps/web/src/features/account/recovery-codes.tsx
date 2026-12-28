import { SITE_NAME } from '@personal-hub/shared';
import { CopyButton } from '../../components/copy-button.tsx';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { Button } from '../../components/ui/button.tsx';

type RecoveryCodesProps = { codes: string[]; onClose: () => void };

function download(text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const link = Object.assign(document.createElement('a'), {
    href: url,
    download: 'recovery-codes.txt',
  });
  link.click();
  URL.revokeObjectURL(url);
}

/** Máy chủ chỉ giữ bản băm, nên đây là lần duy nhất thấy được các mã. Không đóng được bằng phím Esc. */
export function RecoveryCodesDialog({ codes, onClose }: RecoveryCodesProps) {
  const text = `${SITE_NAME} recovery codes. Each one works once.\n\n${codes.join('\n')}\n`;
  return (
    <Modal
      open
      title="Save your recovery codes"
      description={
        <p>
          If you lose your phone, one of these gets you in. Keep them somewhere other than your
          phone. <strong>They won't be shown again.</strong>
        </p>
      }
    >
      <ul className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-md border p-4 font-mono tabular-nums">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <CopyButton text={text} label="Copy codes" />
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            download(text);
          }}
        >
          Download
        </Button>
      </div>
      <ModalActions>
        <Button onClick={onClose}>I saved them</Button>
      </ModalActions>
    </Modal>
  );
}
