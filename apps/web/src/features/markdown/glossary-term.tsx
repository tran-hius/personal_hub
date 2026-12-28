import { useId, type MouseEvent, type PointerEvent, type ReactNode } from 'react';

type GlossaryTermProps = { definition: string; children: ReactNode };

/**
 * Chữ có giải thích. Bấm, chạm và phím Enter do trình duyệt tự lo bằng Popover, nên trang tạo sẵn
 * chạy được cả khi chưa tải xong JavaScript.
 */
export function GlossaryTerm({ definition, children }: GlossaryTermProps) {
  const id = useId();
  return (
    <span className="term">
      <button type="button" className="term-word" popoverTarget={id}>
        {children}
      </button>
      <span popover="auto" id={id} className="term-note">
        {definition}
      </span>
    </span>
  );
}

const termAt = (target: EventTarget | null) =>
  target instanceof Element ? target.closest('.term') : null;

/** `null` khi con trỏ chỉ đi qua lại bên trong cùng một chữ. */
function noteOf({ target, relatedTarget, pointerType }: PointerEvent): HTMLElement | null {
  const term = termAt(target);
  if (pointerType !== 'mouse' || !term || termAt(relatedTarget) === term) return null;
  return term.querySelector<HTMLElement>('.term-note');
}

const isOpen = (note: HTMLElement) => note.matches(':popover-open');
/** Đang hiện chỉ vì con trỏ ở trên chữ, nên đưa con trỏ đi là ẩn. */
const PASSING = 'passing';

/** Rê chuột cũng hiện giải thích. Gắn vào khung bao cả bài, vì phần thân bài là HTML tạo sẵn. */
export const termHover = {
  onPointerOver: (event: PointerEvent) => {
    const note = noteOf(event);
    const source = note?.parentElement?.querySelector('button');
    if (!note || !source || isOpen(note)) return;
    note.showPopover({ source });
    note.classList.add(PASSING);
  },
  onPointerOut: (event: PointerEvent) => {
    const note = noteOf(event);
    if (!note?.classList.contains(PASSING)) return;
    note.classList.remove(PASSING);
    if (isOpen(note)) note.hidePopover();
  },
  /** Trình duyệt sẽ đóng cái đang mở. Đang hiện vì rê chuột thì bấm là muốn giữ lại. */
  onClickCapture: (event: MouseEvent) => {
    const button = event.target instanceof Element && event.target.closest('.term-word');
    const note = button && termAt(button)?.querySelector(`.${PASSING}`);
    if (!note) return;
    note.classList.remove(PASSING);
    event.preventDefault();
  },
};
