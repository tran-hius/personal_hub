import type { AiService } from '@personal-hub/shared';
import { iconOf } from './service-icons.ts';

type Link = { label: string; url: string };
type ServiceText = {
  name: string;
  icon: string | undefined;
  /** Tóm tắt một dòng ở chỗ chọn dịch vụ. */
  cost: string;
  keyPage: Link;
  modelHint: string;
  /** Điều cần biết trước khi dùng, kèm trang để làm việc đó. */
  note: string;
  notePage?: Link;
};

export const AI_SERVICE_TEXTS: Record<AiService, ServiceText> = {
  gemini: {
    name: 'Gemini',
    icon: iconOf('gemini'),
    cost: 'Free, with a daily limit',
    keyPage: { label: 'Google AI Studio', url: 'https://aistudio.google.com/api-keys' },
    modelHint:
      'Flash models are free up to a daily limit. Larger ones, such as Neon and Pro, usually need billing at Google.',
    note: 'On the free plan, Google may use what you send to improve its products.',
  },
  claude: {
    name: 'Claude',
    icon: iconOf('claude'),
    cost: 'Pay for what you use',
    keyPage: { label: 'Claude Console', url: 'https://platform.claude.com/keys/api-keys' },
    modelHint: 'Haiku costs the least. Sonnet and Opus write better and cost more.',
    note: 'The API is billed on its own. A Claude Pro plan does not cover it, so buy a little credit first and set a spend limit.',
    notePage: { label: 'Billing', url: 'https://platform.claude.com/spending/billing' },
  },
};
