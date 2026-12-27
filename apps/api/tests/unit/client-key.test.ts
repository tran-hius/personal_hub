import { expect, test } from 'vitest';
import { clientKey } from '../../src/utils/client-key.ts';

test.each([
  ['203.0.113.7', '203.0.113.7'],
  ['::ffff:203.0.113.7', '203.0.113.7'],
  ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'],
  ['2001:db8:1:2::9', '2001:db8:1:2'],
  ['2001:db8::1', '2001:db8:0:0'],
  ['::1', '0:0:0:0'],
  [undefined, 'unknown'],
  ['x'.repeat(14_000), 'unknown'],
  ['203.0.113.7, 10.0.0.1', 'unknown'],
])('%s được đếm là %s', (ip, key) => {
  expect(clientKey(ip)).toBe(key);
});
