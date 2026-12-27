import { z } from 'zod';
import type { SkillService } from '../skill.service.ts';
import { defineTool, type WritingTool } from './writing-tool.ts';

/** Chỉ đọc, và chỉ các kỹ năng chủ trang đang bật. */
export const skillTool = (skills: SkillService): WritingTool =>
  defineTool({
    name: 'read_skill',
    description: "Read the full text of one of the owner's writing skills, by its exact name.",
    input: z.strictObject({ name: z.string().max(130) }),
    label: ({ name }) => `Following the skill "${name}"`,
    run: async ({ name }) => {
      const skill = (await skills.listEnabled()).find((item) => item.name === name);
      if (!skill) throw new Error('There is no enabled skill with this name');
      return { output: { name: skill.name, content: skill.content } };
    },
  });
