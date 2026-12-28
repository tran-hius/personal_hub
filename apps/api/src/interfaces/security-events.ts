import type { AlertKind } from '@personal-hub/shared';

/** Nơi các phần khác báo chuyện bất thường. Không đợi và không bao giờ ném lỗi, nên việc chính không bị ảnh hưởng. */
export interface SecurityEvents {
  note(kind: AlertKind): void;
}
