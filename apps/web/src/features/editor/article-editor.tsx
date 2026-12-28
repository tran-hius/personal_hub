import type { AdminArticle, PublicTerm } from '@personal-hub/shared';
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Notice } from '../../components/notice.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs.tsx';
import { titleOf } from '../articles/title-of.ts';
import { TrashDialog } from '../articles/trash-dialog.tsx';
import { ReferenceManager } from '../references/reference-manager.tsx';
import { GlossaryContext } from '../markdown/markdown-view.tsx';
import { useGlossary } from '../glossary/use-glossary.ts';
import { ArticleDetails } from './article-details.tsx';
import { AutosavePaused } from './autosave-paused.tsx';
import { ContentTab } from './content-tab.tsx';
import { EditorBar } from './editor-bar.tsx';
import { EditorDialogs } from './editor-dialogs.tsx';
import { ImportDialog } from './file-actions.tsx';
import { HistoryTab } from './history-tab.tsx';
import type { MarkdownInputHandle } from './markdown-input.tsx';
import { useOpenArticle } from './open-article.ts';
import { ReviewTab } from './review-tab.tsx';
import { SaveProblems } from './save-problems.tsx';
import { useArticleForm, type ArticleForm } from './use-article-form.ts';
import { useAutosave } from './use-autosave.ts';
import { useBackup } from './use-backup.ts';
import { useLeaveGuard } from './use-leave-guard.ts';
import { useSaveArticle } from './use-save-article.ts';

type TabName = 'content' | 'details' | 'references' | 'review' | 'history';

/** Ctrl+S ở bất cứ đâu trong trình soạn đều là lưu bài. */
function useSaveShortcut(save: () => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return;
      event.preventDefault();
      save();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [save]);
}

const NO_TERMS: PublicTerm[] = [];

type EditorTabsProps = {
  form: ArticleForm;
  tab: TabName;
  onTabChange: (tab: TabName) => void;
  inputRef: RefObject<MarkdownInputHandle | null>;
  statusBar: ReactNode;
  onImport: () => void;
  inContent: (action: (input: MarkdownInputHandle) => void) => void;
};

function EditorTabs(props: EditorTabsProps) {
  const { form, tab, onTabChange, inputRef, statusBar, onImport, inContent } = props;
  const { fields, setField, replaceText } = form;
  const { data: terms = NO_TERMS } = useGlossary();
  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        onTabChange(value as TabName);
      }}
      className="grid min-w-0 gap-5"
    >
      <TabsList aria-label="Post sections">
        <TabsTrigger value="content">Content</TabsTrigger>
        <TabsTrigger value="details">Details</TabsTrigger>
        <TabsTrigger value="references">Sources ({fields.references.length})</TabsTrigger>
        <TabsTrigger value="review">Review</TabsTrigger>
        <TabsTrigger value="history">History</TabsTrigger>
      </TabsList>
      <TabsContent value="content" forceMount>
        <GlossaryContext value={terms}>
          <ContentTab form={form} inputRef={inputRef} statusBar={statusBar} onImport={onImport} />
        </GlossaryContext>
      </TabsContent>
      <TabsContent value="details">
        <ArticleDetails {...form} />
      </TabsContent>
      <TabsContent value="references">
        <ReferenceManager
          references={fields.references}
          content={fields.content}
          onChange={(references) => {
            setField('references', references);
          }}
          onCite={(key) => {
            inContent((input) => {
              input.insert(`[@${key}]`);
            });
          }}
        />
      </TabsContent>
      <TabsContent value="review">
        <ReviewTab fields={fields} />
      </TabsContent>
      <TabsContent value="history">
        <HistoryTab
          form={form}
          onRestore={(text) => {
            replaceText(text);
            onTabChange('content');
          }}
        />
      </TabsContent>
    </Tabs>
  );
}

/** Tên bài nằm trên tab trình duyệt, để phân biệt khi mở nhiều bài. */
function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | Editor`;
  }, [title]);
}

/** Trình soạn một bài. Đổi sang bài khác thì phải dựng lại từ đầu bằng `key`. */
export function ArticleEditor({ initial }: { initial: AdminArticle }) {
  const form = useArticleForm(initial);
  const backup = useBackup(form);
  const saving = useSaveArticle(form);
  useAutosave(form, saving);
  const [tab, setTab] = useState<TabName>('content');
  const [dialog, setDialog] = useState<'trash' | 'import' | null>(null);
  const blocker = useLeaveGuard(form.isDirty && dialog !== 'trash');
  const inputRef = useRef<MarkdownInputHandle>(null);
  const closeDialog = () => {
    setDialog(null);
  };
  const openImport = () => {
    setDialog('import');
  };

  usePageTitle(titleOf(form.fields));
  useOpenArticle(form);
  useSaveShortcut(() => {
    if (form.isDirty) saving.run('save');
  });

  /** Ô soạn phải hiện ra trước thì mới nhận con trỏ được. */
  const inContent = (action: (input: MarkdownInputHandle) => void) => {
    setTab('content');
    requestAnimationFrame(() => {
      if (inputRef.current) action(inputRef.current);
    });
  };

  const statusBar = (
    <div className="grid gap-2">
      <EditorBar
        form={form}
        saving={saving}
        onImport={openImport}
        onTrash={() => {
          setDialog('trash');
        }}
      />
      {saving.isAutosavePaused && <AutosavePaused run={saving.run} />}
      {saving.error && (
        <SaveProblems
          error={saving.error}
          onGoToLine={(line) => {
            inContent((input) => {
              input.goToLine(line);
            });
          }}
        />
      )}
    </div>
  );

  return (
    <div className="grid gap-5">
      <h1 className="sr-only">Editing: {titleOf(form.fields)}</h1>
      {/* Danh sách lỗi nằm trong phần luôn hiện, để bấm Đăng bài khi đang cuộn ở cuối bài vẫn thấy ngay. */}
      <div
        data-sticky-bar
        className="z-20 border-b bg-background py-2 [@media(min-height:30rem)]:sticky [@media(min-height:30rem)]:top-0"
      >
        {statusBar}
      </div>
      {backup.isUnavailable && (
        <Notice>This browser blocks local backups. Save often so you don't lose your work.</Notice>
      )}
      <EditorTabs
        form={form}
        tab={tab}
        onTabChange={setTab}
        inputRef={inputRef}
        statusBar={statusBar}
        onImport={openImport}
        inContent={inContent}
      />
      <EditorDialogs form={form} backup={backup} saving={saving} blocker={blocker} />
      {dialog === 'trash' && <TrashDialog article={form.article} onClose={closeDialog} />}
      {dialog === 'import' && (
        <ImportDialog
          form={form}
          onImport={(text) => {
            form.replaceText(text);
            setTab('content');
            closeDialog();
          }}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
