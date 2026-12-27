import { describe, expect, test } from 'vitest';
import { analyzeMarkdown, readingMinutes, youtubeVideoId } from '../../src/markdown/index.ts';

const ID = 'dQw4w9WgXcQ';
const citationsOf = (content: string) =>
  analyzeMarkdown(content).citations.map(({ key, line }) => `${key}:${line}`);

describe('trích dẫn', () => {
  test('nhận đúng tên và số dòng ở mọi chỗ có chữ', () => {
    const content = [
      '# Tiêu đề [@a]',
      '',
      'Hai nguồn [@b][@c] và **đậm [@d]**.',
      'Dòng sau [@e]',
      '',
      '> trích [@f]',
      '',
      '- mục [@g]',
      '',
      '| cột |',
      '| --- |',
      '| [@h] |',
      '',
      'Thư a@b.vn rồi [@i], chân trang[^1].',
      '',
      '[^1]: Ghi chú [@k]',
    ].join('\n');
    expect(citationsOf(content)).toEqual([
      'a:1',
      'b:3',
      'c:3',
      'd:3',
      'e:4',
      'f:6',
      'g:8',
      'h:12',
      'i:14',
      'k:16',
    ]);
  });

  test.each([
    ['code trong dòng', '`[@a]`'],
    ['khối code', '```md\n[@a]\n```'],
    ['khối code thụt lề', 'chữ\n\n    [@a]'],
    ['khối code trong danh sách', '- mục\n\n  ```\n  [@a]\n  ```'],
    ['khối code chưa đóng', '```\n[@a]'],
    ['công thức trong dòng', '$[@a]$'],
    ['khối công thức', '$$\n[@a]\n$$'],
    ['chú thích HTML', '<!-- [@a] -->'],
    ['chữ thay thế của ảnh', '![[@a]](https://a.vn/b.png)'],
    ['đã thêm dấu gạch chéo ngược', '\\[@a]'],
    ['có khoảng trắng', '[@a b]'],
    ['chữ của link', '[@tanstack/query](https://tanstack.com)'],
    ['link tới định nghĩa', '[@a][b] và [@a]\n\n[@a]: https://a.vn\n[b]: https://b.vn'],
    ['địa chỉ và tiêu đề của link', '[x](https://a.vn/[@a] "[@b]") <https://a.vn/[@c]>'],
    ['trống', '[@]'],
  ])('bỏ qua: %s', (_name, content) => {
    expect(citationsOf(content)).toEqual([]);
  });

  test('vị trí trỏ đúng dấu ngoặc, kể cả khi có dấu gạch chéo ngược đứng trước', () => {
    const content = 'một [@a] hai \\\\[@b]';
    expect(analyzeMarkdown(content).citations.map(({ offset }) => offset)).toEqual([
      content.indexOf('[@a]'),
      content.indexOf('[@b]'),
    ]);
  });

  test('số dòng vẫn đúng khi đứng sau khối code, và với xuống dòng kiểu Windows', () => {
    expect(citationsOf('```\n[@a]\n[@a]\n```\n\n[@b]')).toEqual(['b:6']);
    expect(citationsOf('một\r\n\r\n[@b]\r\n')).toEqual(['b:3']);
    expect(citationsOf('\\\\[@b]')).toEqual(['b:1']);
  });

  test('nằm trong chữ của một link dài hơn thì vẫn là trích dẫn', () => {
    expect(citationsOf('[xem [@a] nhé](https://a.vn) rồi [@b]')).toEqual(['a:1', 'b:1']);
  });

  test('tên viết sai kiểu vẫn được nhận ra, để báo lỗi thay vì hiện nguyên trong bài', () => {
    expect(citationsOf('[@Ten_Nguon]')).toEqual(['Ten_Nguon:1']);
  });
});

test('ảnh: cả hai cách viết, bỏ qua ảnh nằm trong code', () => {
  const content =
    '![a](https://a.vn/1.png)\n\n`![b](2.png)`\n\nchữ ![c][x]\n\n[x]: https://a.vn/3.png';
  expect(analyzeMarkdown(content).images).toEqual([
    { url: 'https://a.vn/1.png', line: 1 },
    { url: 'https://a.vn/3.png', line: 5 },
  ]);
});

describe('YouTube', () => {
  test.each([
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?list=x&v=${ID}&t=10s`,
    `http://m.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}?si=abc`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/live/${ID}/`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
  ])('nhận %s', (url) => {
    expect(youtubeVideoId(url)).toBe(ID);
  });

  test.each([
    `https://youtube.com.vi-du.net/watch?v=${ID}`,
    `https://youtube.com@vi-du.net/watch?v=${ID}`,
    `https://vi-du.net/?u=https://youtube.com/watch?v=${ID}`,
    `https://xyoutube.com/watch?v=${ID}`,
    `https://youtube.com:8080/watch?v=${ID}`,
    `javascript:alert("youtube.com/watch?v=${ID}")`,
    `//youtube.com/watch?v=${ID}`,
    'https://www.youtube.com/watch?v=ngan',
    'https://www.youtube.com/watch?v="><script>',
    'https://www.youtube.com/@kenh',
    'https://www.youtube.com/',
  ])('từ chối %s', (url) => {
    expect(youtubeVideoId(url)).toBeNull();
  });

  test('chỉ link đứng riêng một dòng mới là trình phát', () => {
    const url = `https://youtu.be/${ID}`;
    const content = [
      url,
      '',
      `Xem ${url} nhé`,
      '',
      `[nhãn](${url})`,
      '',
      'Dòng trên',
      url,
      'dòng dưới',
      '',
      `<${url}>`,
      '',
      '```',
      url,
      '```',
      '',
      `> ${url}`,
    ].join('\n');
    expect(analyzeMarkdown(content).videos).toEqual([
      { videoId: ID, url, line: 1, offset: 0 },
      { videoId: ID, url, line: 8, offset: content.indexOf(url, content.indexOf('Dòng trên')) },
      { videoId: ID, url, line: 11, offset: content.indexOf(`<${url}>`) },
    ]);
  });
});

test('thời gian đọc tăng theo độ dài, ít nhất một phút', () => {
  expect([0, 200, 201, 1000].map((words) => readingMinutes('chữ '.repeat(words)))).toEqual([
    1, 1, 2, 5,
  ]);
});

test('đoạn dán hỏng không làm treo máy chủ', () => {
  const start = performance.now();
  analyzeMarkdown('[@'.repeat(100_000));
  expect(performance.now() - start).toBeLessThan(10_000);
});

test('bài dài nhất cho phép vẫn phân tích nhanh', () => {
  const content = 'Một câu có nguồn [@a] và `code`.\n\n'.repeat(5_500);
  const start = performance.now();
  expect(analyzeMarkdown(content).citations).toHaveLength(5_500);
  expect(performance.now() - start).toBeLessThan(5_000);
});
