import type { VideoUse } from '@personal-hub/shared/markdown';
import type { Paragraph, PhrasingContent, Root, RootContent } from 'mdast';
import { videoNode } from './mdast-nodes.ts';

/** Phần chữ còn lại sau khi tách video, bỏ dấu xuống dòng thừa ở hai đầu. */
function paragraphOf(children: PhrasingContent[]): Paragraph[] {
  const trimmed = children.map((child, index): PhrasingContent => {
    if (child.type !== 'text') return child;
    let { value } = child;
    if (index === 0) value = value.trimStart();
    if (index === children.length - 1) value = value.trimEnd();
    return { ...child, value };
  });
  const isEmpty = trimmed.every((child) => child.type === 'text' && child.value === '');
  return isEmpty ? [] : [{ type: 'paragraph', children: trimmed }];
}

function splitParagraph(
  paragraph: Paragraph,
  videoIds: ReadonlyMap<number, string>,
): RootContent[] {
  const parts: RootContent[] = [];
  let pending: PhrasingContent[] = [];
  for (const child of paragraph.children) {
    const videoId = videoIds.get(child.position?.start.offset ?? -1);
    if (videoId === undefined || child.type !== 'link') {
      pending.push(child);
      continue;
    }
    parts.push(...paragraphOf(pending), videoNode(videoId));
    pending = [];
  }
  return [...parts, ...paragraphOf(pending)];
}

/** Đổi link YouTube đứng riêng một dòng thành trình phát. Phần chữ trước và sau nó thành đoạn riêng. */
export function remarkYoutube({ videos }: { videos: VideoUse[] }) {
  const videoIds = new Map(videos.map(({ offset, videoId }) => [offset, videoId]));
  return (tree: Root) => {
    if (videoIds.size === 0) return;
    tree.children = tree.children.flatMap((child) =>
      child.type === 'paragraph' ? splitParagraph(child, videoIds) : [child],
    );
  };
}
