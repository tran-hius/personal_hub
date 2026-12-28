/** Một mục của từ điển thuật ngữ, dùng chung cho mọi bài. */
export type GlossaryTerm = {
  id: string;
  term: string;
  aliases: string[];
  definition: string;
  createdAt: Date;
  updatedAt: Date;
};
