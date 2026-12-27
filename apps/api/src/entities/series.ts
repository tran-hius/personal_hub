export type Series = {
  id: string;
  name: string;
  slug: string;
  description: string;
  /** Theo thứ tự đọc. Mỗi bài chỉ thuộc một chuỗi, để "bài trước" và "bài sau" luôn rõ ràng. */
  articleIds: string[];
  version: number;
  createdAt: Date;
  updatedAt: Date;
};
