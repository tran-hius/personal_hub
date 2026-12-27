import { useEffect, type RefObject } from 'react';

/** Trợ lý nổi trên cả màn hình soạn bài, nên không bị che. */
const isCovered = (element: Element) =>
  !element.hasAttribute('inert') && !element.hasAttribute('data-assistant');

/** Khi `ref` che hết trang thì phím Tab không được đi vào những phần nằm bên dưới. */
export function useInertBackground(ref: RefObject<HTMLElement | null>, isActive: boolean) {
  useEffect(() => {
    if (!isActive) return;
    const covered: Element[] = [];
    for (
      let node: Element | null = ref.current;
      node && node !== document.body;
      node = node.parentElement
    ) {
      const siblings = [...(node.parentElement?.children ?? [])];
      covered.push(...siblings.filter((other) => other !== node && isCovered(other)));
    }
    for (const element of covered) element.setAttribute('inert', '');
    return () => {
      for (const element of covered) element.removeAttribute('inert');
    };
  }, [ref, isActive]);
}
