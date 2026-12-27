import type { PublishIssue, ValidationIssue } from '@personal-hub/shared';
import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import { detailsOf, messageOf } from '../../services/api-error.ts';

const REQUIRED_NAMES = { title: 'title', excerpt: 'excerpt', content: 'content' };

function describe(issue: PublishIssue): string {
  switch (issue.issue) {
    case 'REQUIRED':
      return `The post is missing its ${REQUIRED_NAMES[issue.field]}.`;
    case 'SLUG_INVALID':
      return "This title can't be turned into a slug. Enter one in the Details tab.";
    case 'CITATION_UNKNOWN':
      return `Line ${issue.line}: this citation has no matching source.`;
    case 'IMAGE_NOT_ALLOWED':
      return `Line ${issue.line}: this image isn't in your image library. Upload it and insert it again.`;
  }
}

const FIELD_NAMES: Record<string, string> = {
  title: 'Title',
  slug: 'URL slug',
  excerpt: 'Excerpt',
  content: 'Content',
  references: 'Sources',
};
function describeInvalid({ field }: ValidationIssue): string {
  const [name = ''] = field.split('.');
  if (name === 'topicIds') return 'A topic no longer exists. Deselect it in the Details tab.';
  return `${FIELD_NAMES[name] ?? field}: not valid.`;
}

type SaveProblemsProps = { error: unknown; onGoToLine: (line: number) => void };

/** Nói rõ từng chỗ cần sửa. Lỗi trong nội dung thì có nút nhảy tới đúng dòng. */
export function SaveProblems({ error, onGoToLine }: SaveProblemsProps) {
  const issues = detailsOf(error, 'ARTICLE_NOT_PUBLISHABLE') ?? [];
  const invalid = detailsOf(error, 'VALIDATION_FAILED') ?? [];
  return (
    <Notice tone="error" className="grid max-h-[35dvh] gap-1 overflow-y-auto">
      <p className="font-semibold">{messageOf(error)}</p>
      <ul className="grid gap-1">
        {[...new Set(invalid.map(describeInvalid))].map((text) => (
          <li key={text}>{text}</li>
        ))}
        {issues.map((issue, index) => (
          <li key={index} className="flex flex-wrap items-center gap-x-3">
            {describe(issue)}
            {issue.line !== null && (
              <Button
                variant="link"
                className="h-auto p-0"
                onClick={() => {
                  onGoToLine(issue.line);
                }}
              >
                Go to line {issue.line}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Notice>
  );
}
