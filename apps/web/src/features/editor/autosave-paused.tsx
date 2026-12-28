import { Notice } from '../../components/notice.tsx';
import { Button } from '../../components/ui/button.tsx';
import type { SaveArticle } from './use-save-article.ts';

/** Bấm nút thì lưu lại như tự bấm Save, và lúc đó mới hỏi giữ bản nào. */
export const AutosavePaused = ({ run }: Pick<SaveArticle, 'run'>) => (
  <Notice className="flex flex-wrap items-center gap-3">
    <span>
      Autosave is paused: this post was edited somewhere else. What you write here is kept in this
      browser.
    </span>
    <Button
      variant="outline"
      size="sm"
      onClick={() => {
        run('save');
      }}
    >
      Choose a version
    </Button>
  </Notice>
);
