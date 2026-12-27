import { SITE_NAME } from '@personal-hub/shared';
import type { MetaDescriptor } from 'react-router';
import { thumbnailOf } from '../media/thumbnail.ts';

const ENV_ORIGIN: unknown = import.meta.env.VITE_SITE_ORIGIN;
/** Địa chỉ thật của website, do script tạo trang đặt. */
export const SITE_ORIGIN = typeof ENV_ORIGIN === 'string' ? ENV_ORIGIN : 'http://localhost:5173';

const SHARE_IMAGE_WIDTH = 1200;

export const NOT_FOUND_META: MetaDescriptor[] = [
  { title: `Page not found | ${SITE_NAME}` },
  { name: 'robots', content: 'noindex' },
];

type PageInfo = {
  path: string;
  /** Trang chủ không có, chỉ hiện tên website. */
  title?: string;
  description: string;
  image?: { url: string; alt: string } | null;
  type?: 'website' | 'article';
};

/** Tiêu đề, mô tả và ảnh khi link được chia sẻ. Có sẵn trong HTML vì Facebook, Zalo không chạy JavaScript. */
export function pageMeta({
  path,
  title,
  description,
  image,
  type = 'website',
}: PageInfo): MetaDescriptor[] {
  const url = SITE_ORIGIN + path;
  const property = (name: string, content: string) => ({ property: `og:${name}`, content });
  return [
    { title: title ? `${title} | ${SITE_NAME}` : SITE_NAME },
    { name: 'description', content: description },
    { tagName: 'link', rel: 'canonical', href: url },
    property('site_name', SITE_NAME),
    property('type', type),
    property('locale', 'en_US'),
    property('url', url),
    property('title', title ?? SITE_NAME),
    property('description', description),
    ...(image
      ? [
          property('image', thumbnailOf(image.url, SHARE_IMAGE_WIDTH)),
          property('image:alt', image.alt),
        ]
      : []),
    { name: 'twitter:card', content: image ? 'summary_large_image' : 'summary' },
  ];
}
