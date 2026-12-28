import {
  MAX_TERMS,
  spellingKey,
  type GlossaryTerm as TermView,
  type TermInput,
} from '@personal-hub/shared';
import type { GlossaryTerm } from '../entities/glossary-term.ts';
import type { GlossaryRepository } from '../interfaces/glossary-repository.ts';
import type { Clock } from '../types/clock.ts';
import { AppError } from '../utils/app-error.ts';
import { createId } from '../utils/create-id.ts';
import type { ContentChangeService } from './content-change.service.ts';

type Dependencies = {
  glossary: GlossaryRepository;
  contentChange: ContentChangeService;
  clock: Clock;
};

const toView = ({ id, term, aliases, definition }: GlossaryTerm): TermView => ({
  id,
  term,
  aliases,
  definition,
});
const spellingsOf = ({ term, aliases }: TermInput) => [term, ...aliases].map(spellingKey);

/** Bỏ cách viết lặp lại trong cùng một mục. */
function withoutRepeats({ term, aliases, definition }: TermInput): TermInput {
  const unique = new Map([...aliases].reverse().map((alias) => [spellingKey(alias), alias]));
  unique.delete(spellingKey(term));
  return { term, aliases: [...unique.values()].reverse(), definition };
}

/** Hai mục cùng một chữ thì không biết phải hiện giải thích nào. */
function rejectTaken(others: GlossaryTerm[], input: TermInput): void {
  const taken = new Set(others.flatMap(spellingsOf));
  if (spellingsOf(input).some((spelling) => taken.has(spelling))) throw new AppError('TERM_TAKEN');
}

/**
 * Từ điển thuật ngữ. Mọi thay đổi đều tăng phiên bản nội dung trong cùng transaction,
 * nên hai lần thêm cùng lúc phải chạy lần lượt và không thể cùng lọt qua bước kiểm tra trùng.
 */
export class GlossaryService {
  readonly #dependencies: Dependencies;

  constructor(dependencies: Dependencies) {
    this.#dependencies = dependencies;
  }

  async list(): Promise<TermView[]> {
    const terms = await this.#dependencies.glossary.list();
    return terms.map(toView).sort((a, b) => a.term.localeCompare(b.term, 'vi'));
  }

  add(raw: TermInput): Promise<TermView> {
    const { glossary, contentChange, clock } = this.#dependencies;
    const input = withoutRepeats(raw);
    return contentChange.run(async (transaction, markPublic) => {
      const existing = await glossary.list(transaction);
      if (existing.length >= MAX_TERMS) throw new AppError('GLOSSARY_FULL');
      rejectTaken(existing, input);
      const now = clock();
      const term = { id: createId(now), ...input, createdAt: now, updatedAt: now };
      await glossary.insert(term, transaction);
      markPublic();
      return toView(term);
    });
  }

  edit(id: string, raw: TermInput): Promise<TermView> {
    const { glossary, contentChange, clock } = this.#dependencies;
    const input = withoutRepeats(raw);
    return contentChange.run(async (transaction, markPublic) => {
      const existing = await glossary.list(transaction);
      const current = existing.find((term) => term.id === id);
      if (!current) throw new AppError('NOT_FOUND');
      rejectTaken(
        existing.filter((term) => term !== current),
        input,
      );
      const term = { ...current, ...input, updatedAt: clock() };
      await glossary.save(term, transaction);
      markPublic();
      return toView(term);
    });
  }

  remove(id: string): Promise<void> {
    const { glossary, contentChange } = this.#dependencies;
    return contentChange.run(async (transaction, markPublic) => {
      const existing = await glossary.list(transaction);
      if (!existing.some((term) => term.id === id)) throw new AppError('NOT_FOUND');
      await glossary.delete(id, transaction);
      markPublic();
    });
  }
}
