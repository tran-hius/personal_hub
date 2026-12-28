export const ID = '6770a1b2c3d4e5f601234567';
export const OTHER_ID = '6770a1b2c3d4e5f601234568';
export const NOW = '2026-12-27T02:00:00.000Z';

export const reference = {
  key: 'goodfellow-2016',
  type: 'publication',
  title: 'Deep Learning',
  authors: null,
  url: 'https://www.deeplearningbook.org',
  publisher: null,
  publishedDate: '2016',
  accessedDate: '2026-12-27',
  note: null,
};

export const image = {
  url: 'https://res.cloudinary.com/demo/a.png',
  alt: 'Sơ đồ',
  width: 800,
  height: 600,
};

export const articleSummary = {
  slug: 'gradient-descent',
  type: 'post',
  title: 'Gradient descent',
  excerpt: 'Máy học bằng cách sửa sai.',
  cover: image,
  topics: [{ slug: 'hoc-may', name: 'Học máy' }],
  pinned: true,
  publishedAt: NOW,
  contentUpdatedAt: NOW,
  readingMinutes: 3,
};

export const publicArticle = { ...articleSummary, content: '# Xin chào', references: [reference] };

export const articleListItem = {
  id: ID,
  type: 'post',
  status: 'draft',
  slug: `nhap-${ID}`,
  title: '',
  topics: [{ id: OTHER_ID, name: 'Học máy' }],
  pinned: false,
  isReady: false,
  publishedAt: null,
  updatedAt: NOW,
  version: 1,
};

export const adminArticle = {
  ...articleListItem,
  excerpt: '',
  content: '',
  cover: null,
  references: [],
  slugLocked: false,
  contentUpdatedAt: NOW,
  createdAt: NOW,
};

export const siteInfo = {
  name: 'HieuTran.in',
  aboutContent: 'Xin chào',
  slogan: 'Học bằng cách làm',
  intro: 'Mình đang học AI.',
  nowLearning: 'RAG',
  nowLearningAt: NOW,
  defaultSort: 'newest',
};
