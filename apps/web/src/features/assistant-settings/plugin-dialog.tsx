import type { WriterPlugin } from '@personal-hub/shared';
import { FolderOpen } from 'lucide-react';
import { useRef, useState } from 'react';
import { Modal, ModalActions } from '../../components/modal.tsx';
import { Notice } from '../../components/notice.tsx';
import { plural } from '../../components/plural.ts';
import { Button } from '../../components/ui/button.tsx';
import { messageOf } from '../../services/api-error.ts';
import { assistantSettingsApi } from '../../services/assistant-settings-api.ts';
import { PluginFolderError, readPluginFolder, type PluginFolder } from './plugin-folder.ts';
import { useSettingsChange } from './use-assistant-settings.ts';

function FolderButton({ onChoose }: { onChoose: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="justify-self-start"
        onClick={() => input.current?.click()}
      >
        <FolderOpen /> Choose plugin folder
      </Button>
      <input
        ref={input}
        type="file"
        webkitdirectory=""
        multiple
        aria-label="Plugin folder"
        className="hidden"
        onChange={({ target }) => {
          const files = [...(target.files ?? [])];
          target.value = '';
          if (files.length > 0) onChoose(files);
        }}
      />
    </>
  );
}

const Preview = ({ folder: { plugin, skipped, leftOut, outside } }: { folder: PluginFolder }) => (
  <section aria-label="What will be added" className="grid gap-3 rounded-md border p-4">
    <h3 className="text-lg wrap-anywhere">
      {plugin.name}
      {plugin.version && <span className="text-muted-foreground"> {plugin.version}</span>}
    </h3>
    {plugin.description && <p className="text-sm">{plugin.description}</p>}
    <p className="text-sm">{plural(plugin.skills.length, 'skill')}:</p>
    <ul className="max-h-48 list-disc overflow-y-auto pl-5 text-sm">
      {plugin.skills.map(({ name }) => (
        <li key={name} className="wrap-anywhere">
          {name}
        </li>
      ))}
    </ul>
    {skipped.length > 0 && (
      <p className="text-sm text-muted-foreground">Can't be added: {skipped.join(', ')}.</p>
    )}
    {outside > 0 && (
      <p className="text-sm text-muted-foreground">
        {plural(outside, 'more skill')} in this folder {outside === 1 ? 'is' : 'are'} not part of
        this plugin, so {outside === 1 ? 'it is' : 'they are'} left out.
      </p>
    )}
    {leftOut.length > 0 && (
      <p className="text-sm text-muted-foreground">
        Left out, because the writer never runs programs: {leftOut.join(', ')}.
      </p>
    )}
  </section>
);

type PluginDialogProps = { plugins: WriterPlugin[]; onClose: () => void };

/** Thêm một plugin từ thư mục trên máy, hoặc cập nhật plugin đã có cùng tên. */
export function PluginDialog({ plugins, onClose }: PluginDialogProps) {
  const [folder, setFolder] = useState<PluginFolder | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const latestRead = useRef(0);
  const { mutate, isPending, error, reset } = useSettingsChange(assistantSettingsApi.installPlugin);
  const isUpdate = plugins.some(({ name }) => name === folder?.plugin.name);
  const choose = async (files: File[]) => {
    // Thư mục chọn trước mà đọc xong sau thì không được thay thư mục vừa chọn.
    const id = ++latestRead.current;
    setFolder(null);
    setProblem(null);
    reset();
    try {
      const read = await readPluginFolder(files);
      if (id === latestRead.current) setFolder(read);
    } catch (cause) {
      if (id !== latestRead.current) return;
      const isKnown = cause instanceof PluginFolderError;
      setProblem(isKnown ? cause.message : "This folder can't be read.");
    }
  };
  const message = problem ?? (error && messageOf(error));
  return (
    <Modal
      open
      isWide
      onClose={onClose}
      title="Add a plugin"
      description="A plugin is a folder of skills. Only the text of its SKILL.md files is added; nothing in it is ever run. Unzip it first if you downloaded a ZIP."
    >
      <div className="grid gap-4">
        <FolderButton onChoose={(files) => void choose(files)} />
        {folder && <Preview folder={folder} />}
        {isUpdate && (
          <p className="text-sm">
            You already have this plugin. Its skills will be replaced with these, and the ones you
            turned off stay off.
          </p>
        )}
        {message && <Notice tone="error">{message}</Notice>}
        <ModalActions>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!folder || isPending}
            onClick={() => {
              if (folder) mutate(folder.plugin, { onSuccess: onClose });
            }}
          >
            {isUpdate ? 'Update plugin' : 'Add plugin'}
          </Button>
        </ModalActions>
      </div>
    </Modal>
  );
}
