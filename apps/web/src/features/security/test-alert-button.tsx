import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { messageOf } from '../../services/api-error.ts';
import { TEST_RESULTS } from './describe-alert.ts';
import { useSendTestAlert } from './use-security.ts';

/** Thử chuông và email, để biết chắc chúng chạy trước khi có chuyện thật. */
export function TestAlertButton() {
  const { mutate, isPending, data, error } = useSendTestAlert();
  return (
    <div className="grid justify-items-start gap-3">
      <Button
        variant="outline"
        disabled={isPending}
        onClick={() => {
          mutate(undefined);
        }}
      >
        {isPending ? 'Sending' : 'Send test alert'}
      </Button>
      {error && <Notice tone="error">{messageOf(error)}</Notice>}
      {data && <Notice>{TEST_RESULTS[data.email]}</Notice>}
    </div>
  );
}
