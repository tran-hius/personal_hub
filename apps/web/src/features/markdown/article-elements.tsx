import type { ComponentProps } from 'react';
import { referenceAnchor } from './references.ts';

/** Phải khớp tới hết địa chỉ, nếu không phần đuôi mang theo được chữ tùy ý. Giống cách máy chủ kiểm tra. */
const OWN_IMAGE =
  /^https:\/\/res\.cloudinary\.com\/[^/?#]+\/image\/upload\/(?:[^?#]*\/)?personal-hub\/[0-9a-f]{24}(?:\.[a-z0-9]+)?$/;

export const isOwnImage = (url: string): boolean => OWN_IMAGE.test(url);

/** Bộ lọc xóa địa chỉ nguy hiểm. Khi đó chỉ còn phần chữ, không để lại một link không đi đâu. */
export function ArticleLink({ href, children }: ComponentProps<'a'>) {
  if (!href) return <span>{children}</span>;
  const isExternal = /^(?:https?:)?\/\//i.test(href);
  return (
    <a href={href} {...(isExternal && { target: '_blank', rel: 'noopener noreferrer' })}>
      {children}
    </a>
  );
}

/** Chỉ hiện ảnh của chính trang này, vì ảnh ở nơi khác có thể bị thay hoặc dùng để theo dõi người đọc. */
export function ArticleImage({ src, alt = '' }: ComponentProps<'img'>) {
  if (typeof src !== 'string' || !isOwnImage(src))
    return <em>[This image can't be shown. Upload it with Add image.]</em>;
  return <img src={src} alt={alt} loading="lazy" />;
}

export const ScrollableTable = ({ children }: ComponentProps<'table'>) => (
  // Bảng rộng cuộn trong khung riêng. Có tabIndex để cuộn được bằng bàn phím.
  <div className="table-scroll" tabIndex={0} role="region" aria-label="Table">
    <table>{children}</table>
  </div>
);

type CitationMarkProps = { citationKey: string; number: number | undefined };

export function CitationMark({ citationKey, number }: CitationMarkProps) {
  if (number === undefined)
    return (
      <strong className="text-destructive" title="No source has this name">
        [@{citationKey}?]
      </strong>
    );
  return (
    <cite className="citation not-italic">
      <a href={`#${referenceAnchor(citationKey)}`} aria-label={`Source ${number}`}>
        [{number}]
      </a>
    </cite>
  );
}

export const YoutubePlayer = ({ videoId }: { videoId: string }) => (
  <figure>
    <iframe
      className="aspect-video w-full"
      src={`https://www.youtube-nocookie.com/embed/${videoId}`}
      title="Video YouTube"
      loading="lazy"
      allow="encrypted-media; picture-in-picture; fullscreen"
      referrerPolicy="strict-origin-when-cross-origin"
      sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
    />
    <figcaption className="mt-2 text-sm">
      <ArticleLink href={`https://www.youtube.com/watch?v=${videoId}`}>
        Watch on YouTube
      </ArticleLink>
    </figcaption>
  </figure>
);
