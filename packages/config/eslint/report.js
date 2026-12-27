import tseslint from 'typescript-eslint';
import { qualityWarnings } from './quality.js';

/** Chỉ đo độ phức tạp. Bỏ qua mọi `eslint-disable`, để ngoại lệ vẫn hiện trong báo cáo. */
export default tseslint.config(
  { ignores: ['**/node_modules/', '**/dist/', '**/build/', '**/.react-router/', '**/coverage/'] },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'off' },
  },
  ...qualityWarnings,
);
