import type { AiService } from '@personal-hub/shared';

const FILES = import.meta.glob<string>('./service-icons/*.{png,webp,svg}', {
  eager: true,
  import: 'default',
});

/**
 * Hình của một dịch vụ. File ảnh chủ trang tự đặt vào `service-icons/`, ví dụ `claude.png`,
 * được dùng trước. Không có thì dùng hình tự vẽ `claude.svg`.
 */
export const iconOf = (service: AiService): string | undefined =>
  ['png', 'webp', 'svg']
    .map((type) => FILES[`./service-icons/${service}.${type}`])
    .find((file) => file !== undefined);
