import { SITE_NAME } from '@personal-hub/shared';

/** Tên riêng cho từng trang quản trị, để phân biệt được các tab đang mở. */
export const adminMeta = (title: string) => () => [
  { title: `${title} | Admin ${SITE_NAME}` },
  { name: 'robots', content: 'noindex' },
];
