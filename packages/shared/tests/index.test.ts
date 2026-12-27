import { expect, test } from 'vitest';
import { SITE_NAME } from '../src/index.ts';

test('tên website dùng chung cho web và api', () => {
  expect(SITE_NAME).toBe('HieuTran.in');
});
