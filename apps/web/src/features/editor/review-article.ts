import { plural } from '../../components/plural.ts';
import { toSlug } from '@personal-hub/shared';
import { readingMinutes } from '@personal-hub/shared/markdown';
import { isOwnImage } from '../markdown/article-elements.tsx';
import { tryAnalyze } from '../markdown/analysis.ts';
import type { ArticleFields } from './article-fields.ts';

/** `error`: chưa đăng được. `warning`: đăng được nhưng nên sửa. */
export type ReviewLevel = 'good' | 'warning' | 'error';
export type ReviewItem = { level: ReviewLevel; text: string };
export type Review = { items: ReviewItem[]; words: number; minutes: number };

const TITLE_LIMIT = 60;
const EXCERPT_RANGE = { min: 50, max: 160 };
const LONG_ARTICLE_WORDS = 300;
const HEADING = /^#{2,3} /m;

const required = (value: string, name: string): ReviewItem[] =>
  value.trim() === '' ? [{ level: 'error', text: `The ${name} is missing.` }] : [];

function reviewTitle({ title }: ArticleFields): ReviewItem[] {
  if (title.trim() === '') return required(title, 'title');
  return title.length > TITLE_LIMIT
    ? [
        {
          level: 'warning',
          text: `The title is ${title.length} characters long. Google usually cuts it after ${TITLE_LIMIT}.`,
        },
      ]
    : [{ level: 'good', text: 'The title is a good length.' }];
}

function reviewExcerpt({ excerpt }: ArticleFields): ReviewItem[] {
  const { min, max } = EXCERPT_RANGE;
  if (excerpt.trim() === '') return required(excerpt, 'excerpt');
  return excerpt.length < min || excerpt.length > max
    ? [
        {
          level: 'warning',
          text: `The excerpt is ${excerpt.length} characters long. Aim for ${min} to ${max}.`,
        },
      ]
    : [{ level: 'good', text: 'The excerpt is a good length.' }];
}

/** Tiêu đề chỉ có chữ Hán hay biểu tượng thì không tạo được đường dẫn. */
function reviewSlug({ title, slug }: ArticleFields): ReviewItem[] {
  const isMissing = slug.startsWith('nhap-') && title.trim() !== '' && toSlug(title, 120) === '';
  return isMissing
    ? [
        {
          level: 'error',
          text: "The title can't be turned into a slug. Enter one in the Details tab.",
        },
      ]
    : [];
}

/** Ghi chú không có phần này, vì máy chủ tự đặt tên và mô tả theo nội dung. */
const reviewHeadline = (fields: ArticleFields): ReviewItem[] => [
  ...reviewTitle(fields),
  ...reviewSlug(fields),
  ...reviewExcerpt(fields),
];

function reviewContent(
  { type, content, references, cover }: ArticleFields,
  words: number,
): ReviewItem[] {
  const analysis = tryAnalyze(content);
  if (!analysis)
    return [{ level: 'error', text: 'The content has too many nested marks to read.' }];
  const { citations, images } = analysis;
  const known = new Set(references.map(({ key }) => key));
  const unknown = citations.filter(({ key }) => !known.has(key)).length;
  const foreign = images.filter(({ url }) => !isOwnImage(url)).length;
  const cited = new Set(citations.map(({ key }) => key));
  const unused = references.filter(({ key }) => !cited.has(key)).length;
  const isHardToScan = words > LONG_ARTICLE_WORDS && !HEADING.test(content);
  const problems: [boolean, ReviewItem][] = [
    [
      unknown > 0,
      { level: 'error', text: `${plural(unknown, 'citation')} without a matching source.` },
    ],
    [
      foreign > 0,
      { level: 'error', text: `${plural(foreign, 'image')} not in your image library.` },
    ],
    [isHardToScan, { level: 'warning', text: 'This is a long post with no headings.' }],
    [unused > 0, { level: 'warning', text: `${plural(unused, 'source')} not cited in the post.` }],
    [
      cover === null && type !== 'note',
      { level: 'warning', text: 'No cover image, so the share card will be text only.' },
    ],
  ];
  return problems.filter(([isFound]) => isFound).map(([, item]) => item);
}

/** Xem nhanh bài đã sẵn sàng chưa. Lúc đăng thì máy chủ vẫn là nơi quyết định. */
export function reviewArticle(fields: ArticleFields): Review {
  const words = fields.content.match(/\S+/g)?.length ?? 0;
  return {
    words,
    minutes: readingMinutes(fields.content),
    items: [
      ...(fields.type === 'note' ? [] : reviewHeadline(fields)),
      ...required(fields.content, 'content'),
      ...reviewContent(fields, words),
    ],
  };
}
