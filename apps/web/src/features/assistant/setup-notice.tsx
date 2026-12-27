import { Link } from 'react-router';
import { Button } from '../../components/ui/button.tsx';
import { assistant, type Readiness } from './assistant-store.ts';

const Setup = () => (
  <>
    <p>
      The writer needs an API key: a free one from Gemini, or a paid one from Claude. You only do
      this once.
    </p>
    <Button asChild className="justify-self-start">
      <Link to="/admin/writer">Add a key</Link>
    </Button>
  </>
);

/** Vì sao chưa chat được, và việc cần làm. */
export const SetupNotice = ({ readiness }: { readiness: Readiness }) => (
  <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-5 text-sm">
    {readiness === 'signed-out' && (
      <p>
        <Link to="/admin" className="text-link underline">
          Sign in
        </Link>{' '}
        to use the writer.
      </p>
    )}
    {readiness === 'unreachable' && <p>Can't reach the server right now.</p>}
    {typeof readiness === 'object' && <Setup />}
    {readiness === 'unreachable' && (
      <Button
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={() => void assistant.checkReadiness()}
      >
        Try again
      </Button>
    )}
  </div>
);
