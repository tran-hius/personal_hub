import type { Data, Node, Parent, PhrasingContent, RootContent } from 'mdast';

/**
 * Hai loại phần tử riêng của bài viết. `data.hName` cho biết chúng thành thẻ HTML nào.
 * Bài viết không chạy HTML thô, nên chỉ code trong thư mục này tạo ra được các thẻ và thuộc tính đó.
 */
type CustomNode<T extends string> = Node & {
  type: T;
  data: Data & { hName: string; hProperties: object };
};
export type CitationNode = CustomNode<'citation'>;
export type VideoNode = CustomNode<'youtubeVideo'>;

declare module 'mdast' {
  interface PhrasingContentMap {
    citation: CitationNode;
  }
  interface RootContentMap {
    citation: CitationNode;
    youtubeVideo: VideoNode;
  }
}

export const citationNode = (key: string): CitationNode => ({
  type: 'citation',
  data: { hName: 'cite', hProperties: { dataCitation: key } },
});

export const videoNode = (videoId: string): VideoNode => ({
  type: 'youtubeVideo',
  data: { hName: 'figure', hProperties: { dataVideoId: videoId } },
});

/** Thay từng phần tử con bằng không, một hay nhiều phần tử khác, ở mọi tầng của bài. */
export function replaceChildren(
  parent: Parent,
  replace: (child: RootContent) => (RootContent | PhrasingContent)[],
): void {
  parent.children = parent.children.flatMap((child) => {
    if ('children' in child) replaceChildren(child, replace);
    return replace(child);
  });
}
