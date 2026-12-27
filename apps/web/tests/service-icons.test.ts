import { expect, test } from 'vitest';
import { iconOf } from '../src/features/assistant-settings/service-icons.ts';

test('mỗi dịch vụ đều có hình', () => {
  expect(iconOf('gemini')).toBeTruthy();
  expect(iconOf('claude')).toBeTruthy();
  expect(iconOf('claude')).not.toBe(iconOf('gemini'));
});
