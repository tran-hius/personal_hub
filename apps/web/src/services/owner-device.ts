import { attempt } from './browser-storage.ts';

const KEY = 'personal-hub:owner';

/** Nhớ rằng đây là máy của chủ trang, để lượt chính chủ đọc bài không bị tính vào lượt xem. */
export const ownerDevice = {
  remember: () => {
    attempt(() => {
      localStorage.setItem(KEY, '1');
    }, undefined);
  },
  forget: () => {
    attempt(() => {
      localStorage.removeItem(KEY);
    }, undefined);
  },
  isOwner: () => attempt(() => localStorage.getItem(KEY) !== null, false),

  /** Gọi khi một cửa sổ khác đăng nhập hoặc đăng xuất. */
  subscribe: (listener: () => void) => {
    const onStorage = ({ key }: StorageEvent) => {
      // `key` là `null` khi toàn bộ bộ nhớ của trang bị xóa.
      if (key === KEY || key === null) listener();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
    };
  },
};
