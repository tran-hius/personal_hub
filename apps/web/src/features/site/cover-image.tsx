import { cn } from '../../components/ui/cn.ts';
import { thumbnailOf } from '../media/thumbnail.ts';
import type { ArticleCardData } from './site-data.server.ts';

type CoverImageProps = {
  cover: NonNullable<ArticleCardData['cover']>;
  /** Chỗ rộng nhất mà ảnh chiếm trên màn hình, tính bằng pixel. */
  width: number;
  /** Ảnh nằm ngay đầu trang thì tải luôn, các ảnh khác đợi người đọc cuộn tới. */
  isFirst?: boolean;
  className?: string;
};

export const CoverImage = ({ cover, width, isFirst = false, className }: CoverImageProps) => (
  <img
    src={thumbnailOf(cover.url, width)}
    srcSet={`${thumbnailOf(cover.url, width)} 1x, ${thumbnailOf(cover.url, width * 2)} 2x`}
    alt={cover.alt}
    width={cover.width}
    height={cover.height}
    loading={isFirst ? 'eager' : 'lazy'}
    className={cn('bg-muted object-cover', className)}
  />
);
