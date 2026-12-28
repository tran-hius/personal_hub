import type { CreateArticleInput } from '@personal-hub/shared';

type Template = CreateArticleInput & { name: string; content: string };

/** Mỗi đề mục là một câu hỏi để trả lời. Không viết sẵn câu nào, để không có chữ mẫu nào lọt ra trang công khai. */
const outline = (...questions: string[]) =>
  questions.map((question) => `## ${question}\n`).join('\n\n');

export const POST_TEMPLATES: Template[] = [
  {
    name: 'Explain a concept',
    type: 'post',
    content: outline(
      'What problem does it solve?',
      'What is it, in one paragraph?',
      'How does it work?',
      'A small example',
      'Where does it break down?',
      'What to read next',
    ),
  },
  {
    name: 'Step-by-step guide',
    type: 'post',
    content: outline(
      'What will you have at the end?',
      'What do you need first?',
      'Step 1',
      'Step 2',
      'Step 3',
      'What if it does not work?',
    ),
  },
  {
    name: 'Experiment log',
    type: 'post',
    content: outline(
      'What did I want to find out?',
      'What did I expect?',
      'What did I do?',
      'What happened?',
      'What will I try next?',
    ),
  },
  {
    name: 'News roundup',
    type: 'post',
    content: outline('The short version', 'What is new?', 'Why does it matter?', 'What to watch'),
  },
  {
    name: 'Project wrap-up',
    type: 'project',
    content: outline(
      'What did I build?',
      'Why did I build it?',
      'How does it work?',
      'What was hard?',
      'What would I do differently?',
    ),
  },
];
