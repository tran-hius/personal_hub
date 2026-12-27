import { MAX_SKILLS } from '@personal-hub/shared';
import { adminMeta } from '../../components/admin-meta.ts';
import { QueryState } from '../../components/query-state.tsx';
import { PluginsPanel } from '../../features/assistant-settings/plugins-panel.tsx';
import { ServicePanels } from '../../features/assistant-settings/service-panels.tsx';
import { SkillsPanel } from '../../features/assistant-settings/skills-panel.tsx';
import { useAssistantSettings } from '../../features/assistant-settings/use-assistant-settings.ts';
import { WritingDesk } from '../../features/assistant-settings/writing-desk.tsx';

export const meta = adminMeta('AI writer');

/** Dịch vụ AI, khóa, model, kỹ năng và plugin của trợ lý viết bài. */
export default function WriterPage() {
  const query = useAssistantSettings();
  return (
    <QueryState query={query}>
      {(settings) => (
        <div className="grid gap-6">
          <WritingDesk settings={settings} />
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <ServicePanels settings={settings} />
            <div className="grid min-w-0 gap-6">
              <SkillsPanel
                skills={settings.skills.filter(({ plugin }) => plugin === null)}
                isFull={settings.skills.length >= MAX_SKILLS}
              />
              <PluginsPanel plugins={settings.plugins} skills={settings.skills} />
            </div>
          </div>
        </div>
      )}
    </QueryState>
  );
}
