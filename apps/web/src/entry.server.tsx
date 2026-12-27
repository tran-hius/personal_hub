import { renderToReadableStream } from 'react-dom/server';
import { ServerRouter, type EntryContext } from 'react-router';

/**
 * Dựng HTML của một trang. React Router có sẵn một bản mặc định, nhưng bản đó tự cài thêm thư viện `isbot`
 * vào dự án. Trang ở đây luôn đợi dựng xong hết mới trả lời, nên không cần phân biệt người với bot.
 */
export default async function handleRequest(
  request: Request,
  status: number,
  headers: Headers,
  context: EntryContext,
): Promise<Response> {
  const body = await renderToReadableStream(<ServerRouter context={context} url={request.url} />);
  await body.allReady;
  headers.set('Content-Type', 'text/html');
  return new Response(body, { status, headers });
}
