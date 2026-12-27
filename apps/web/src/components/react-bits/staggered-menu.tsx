import { useRef, type CSSProperties, type ReactNode } from 'react';
import { NavLink } from 'react-router';
import './staggered-menu.css';

export type StaggeredMenuItem = { to: string; label: string };
type StaggeredMenuProps = {
  id: string;
  items: StaggeredMenuItem[];
  /** Màu của các lớp trượt vào trước tấm menu, theo thứ tự. */
  layers: string[];
  /** Logo hiện lại trên tấm menu, đúng chỗ của logo trên trang. */
  logo: ReactNode;
  /** Lề của thanh trên cùng, giống thanh trên trang để nút Close nằm đúng chỗ nút Menu. */
  barClassName: string;
};

const at = (index: number) => ({ '--sm-index': index }) as CSSProperties;
const TOGGLE = 'sm-toggle -mr-2 inline-flex min-h-11 items-center gap-2 px-2 text-sm font-semibold';

const ToggleFace = ({ words }: { words: string[] }) => (
  <>
    <span className="sm-words" aria-hidden="true">
      <span>
        {words.map((word, index) => (
          <span key={index}>{word}</span>
        ))}
      </span>
    </span>
    <span className="sm-plus" aria-hidden="true" />
  </>
);

/**
 * Staggered Menu của React Bits. Khác bản gốc: chuyển động viết bằng CSS thay cho GSAP, và việc mở, đóng
 * do `popover` của trình duyệt lo. Nhờ vậy menu mở được cả khi trang không có JavaScript (trang 404),
 * phím Escape đóng menu rồi trả bàn phím về nút, và mục trong menu đang đóng không bấm Tab tới được.
 */
export function StaggeredMenu({ id, items, layers, logo, barClassName }: StaggeredMenuProps) {
  const menu = useRef<HTMLDivElement>(null);
  const close = () => {
    menu.current?.hidePopover();
  };
  return (
    <>
      <button type="button" popoverTarget={id} aria-label="Open menu" className={TOGGLE}>
        <ToggleFace words={['Menu']} />
      </button>
      <div ref={menu} id={id} popover="auto" className="sm-menu">
        {layers.map((color, index) => (
          <div
            key={color}
            className="sm-layer"
            style={{ ...at(index), background: color }}
            aria-hidden="true"
          />
        ))}
        <div className="sm-panel bg-card">
          <nav aria-label="Main" className="px-4 pt-[clamp(4.5rem,13dvh,7rem)] pb-6 sm:px-6">
            <ul className="grid">
              {items.map(({ to, label }, index) => (
                <li key={to} className="sm-item" style={at(index)}>
                  <NavLink
                    to={to}
                    prefetch="intent"
                    onClick={close}
                    className="inline-flex items-start gap-3 pr-2 -outline-offset-2 hover:text-primary aria-[current=page]:text-primary"
                  >
                    <span className="sm-label font-serif text-[clamp(2rem,min(15vw,11dvh),4rem)] leading-[1.3] font-semibold tracking-tight">
                      {label}
                    </span>
                    <span
                      className="sm-number pt-3 font-mono text-sm text-primary"
                      aria-hidden="true"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className={`sm-bar absolute inset-x-0 top-0 ${barClassName}`}>
          {logo}
          <button
            type="button"
            popoverTarget={id}
            popoverTargetAction="hide"
            aria-label="Close menu"
            className={TOGGLE}
          >
            <ToggleFace words={['Menu', 'Close', 'Menu', 'Close']} />
          </button>
        </div>
      </div>
    </>
  );
}
