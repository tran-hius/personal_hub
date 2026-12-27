import tseslint from 'typescript-eslint';
import { layerRules } from './layers.js';
import { qualityGate } from './quality.js';

export default tseslint.config(
  {
    ignores: ['**/node_modules/', '**/dist/', '**/build/', '**/.react-router/', '**/coverage/'],
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true },
    },
    rules: {
      eqeqeq: 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      // `throw data(null, { status: 404 })` là cách React Router báo mã lỗi của trang.
      '@typescript-eslint/only-throw-error': [
        'error',
        { allow: [{ from: 'package', name: 'DataWithResponseInit', package: 'react-router' }] },
      ],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  {
    // Mã chép từ shadcn và React Bits, giữ gần bản gốc để dễ cập nhật. Vẫn kiểm tra kiểu đầy đủ bằng TypeScript.
    files: ['apps/web/src/components/ui/**', 'apps/web/src/components/react-bits/**'],
    rules: {
      eqeqeq: 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/restrict-template-expressions': 'off',
    },
  },
  layerRules,
  ...qualityGate,
);
