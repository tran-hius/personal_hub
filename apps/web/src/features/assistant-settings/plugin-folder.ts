import { MAX_SKILLS, type CreateSkillInput, type InstallPluginInput } from '@personal-hub/shared';
import { MAX_SKILL_CONTENT, parseSkillFile } from './skill-file.ts';

/** Những phần của một plugin mà trợ lý không dùng. Nói ra để không ai tưởng là chúng đang chạy. */
const LEFT_OUT: Record<string, string> = {
  hooks: 'hooks',
  agents: 'agents',
  commands: 'commands',
  scripts: 'scripts',
  '.mcp.json': 'connectors',
};
/** Máy chủ nhận tối đa 1 MB một lần gửi. */
const MAX_BYTES = 950_000;
/** Gói phụ thuộc và lịch sử git không phải là phần của plugin. */
const NOT_PLUGIN = /\/(?:node_modules|\.git)\//;
const MANIFEST = '.claude-plugin/plugin.json';

export type PluginFolder = {
  plugin: InstallPluginInput;
  /** Các kỹ năng không thêm được, kèm lý do. */
  skipped: string[];
  leftOut: string[];
  /** Số kỹ năng nằm ngoài thư mục của plugin này, ví dụ của một plugin khác tải chung. */
  outside: number;
};
/** Thư mục không dùng được. `message` hiện thẳng cho người dùng. */
export class PluginFolderError extends Error {}

type Manifest = { name?: unknown; version?: unknown; description?: unknown };
type PlacedFile = { file: File; path: string };

const textOf = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
/** Tên plugin nằm trong địa chỉ API, nên chỉ giữ chữ, số, gạch và dấu chấm. */
const toPluginName = (text: string) =>
  text
    .replace(/[^\w.-]+/g, '-')
    .replace(/^[-.]+/, '')
    .slice(0, 60) || 'plugin';

/** Thư mục gốc của plugin: nơi có file khai báo. Không có thì là thư mục vừa chọn. */
function findRoot(files: PlacedFile[], chosen: string): string {
  const roots = files
    .filter(({ path }) => path.endsWith(`/${MANIFEST}`))
    .map(({ path }) => path.slice(0, -MANIFEST.length));
  const depthOf = (root: string) => root.split('/').length;
  const top = Math.min(...roots.map(depthOf));
  const highest = roots.filter((root) => depthOf(root) === top);
  if (highest.length > 1)
    throw new PluginFolderError(
      `This folder holds ${highest.length} plugins. Choose the folder of one of them: ${highest
        .map((root) => root.split('/').at(-2))
        .join(', ')}.`,
    );
  return highest[0] ?? `${chosen}/`;
}

async function readManifest(files: PlacedFile[], root: string): Promise<Manifest> {
  const text = await files.find(({ path }) => path === root + MANIFEST)?.file.text();
  try {
    return (JSON.parse(text ?? '{}') as Manifest | null) ?? {};
  } catch {
    throw new PluginFolderError("The plugin's plugin.json file can't be read.");
  }
}

async function readSkills(files: PlacedFile[]) {
  const skills = new Map<string, CreateSkillInput>();
  const skipped: string[] = [];
  for (const { file, path } of files) {
    const folder = path.split('/').at(-2) ?? 'skill';
    const skill = parseSkillFile(await file.text(), folder);
    if (skill.content === '') skipped.push(`${skill.name} (empty)`);
    else if (skill.content.length > MAX_SKILL_CONTENT) skipped.push(`${skill.name} (too long)`);
    else if (skills.has(skill.name.toLowerCase()))
      skipped.push(`${skill.name} (same name as another)`);
    else
      skills.set(skill.name.toLowerCase(), {
        ...skill,
        description: skill.description || skill.name,
      });
  }
  return { skills: [...skills.values()], skipped };
}

function assertFits(skills: CreateSkillInput[]): void {
  if (skills.length > MAX_SKILLS)
    throw new PluginFolderError(
      `This plugin has ${skills.length} skills. The writer can hold ${MAX_SKILLS} in all.`,
    );
  if (new TextEncoder().encode(JSON.stringify(skills)).length > MAX_BYTES)
    throw new PluginFolderError('This plugin has too much text. The limit is about 1 MB in all.');
}

/** Đọc thư mục của một plugin. Chỉ phần chữ của các file `SKILL.md` được lấy, còn lại không rời khỏi máy. */
export async function readPluginFolder(list: File[]): Promise<PluginFolder> {
  const files = list
    .map((file) => ({ file, path: file.webkitRelativePath }))
    .filter(({ path }) => !NOT_PLUGIN.test(path));
  const chosen = files[0]?.path.split('/')[0] ?? 'plugin';
  const root = findRoot(files, chosen);
  const manifest = await readManifest(files, root);
  const allGuides = files.filter(({ path }) => path.endsWith('/SKILL.md'));
  const guides = allGuides.filter(({ path }) => path.startsWith(root));
  const listed = guides.filter(({ path }) => path.startsWith(`${root}skills/`));
  const { skills, skipped } = await readSkills(listed.length > 0 ? listed : guides);
  if (skills.length === 0)
    throw new PluginFolderError(
      'No usable skills here. A plugin needs at least one SKILL.md file.',
    );
  assertFits(skills);
  const parts = new Set(
    files
      .filter(({ path }) => path.startsWith(root))
      .map(({ path }) => path.slice(root.length).split('/')[0] ?? ''),
  );
  return {
    plugin: {
      name: toPluginName(textOf(manifest.name) || chosen),
      version: textOf(manifest.version).slice(0, 40) || null,
      description: textOf(manifest.description).slice(0, 1024),
      skills,
    },
    skipped,
    outside: allGuides.length - guides.length,
    leftOut: Object.keys(LEFT_OUT)
      .filter((part) => parts.has(part))
      .map((part) => LEFT_OUT[part] ?? part),
  };
}
