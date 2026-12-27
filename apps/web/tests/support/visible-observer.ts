type Callback = (entries: { isIntersecting: boolean; target: Element }[]) => void;

/** Trình duyệt giả coi mọi thứ đang nằm trên màn hình. */
export class VisibleObserver {
  readonly #callback: Callback;
  constructor(callback: Callback) {
    this.#callback = callback;
  }
  observe = (target: Element) => {
    this.#callback([{ isIntersecting: true, target }]);
  };
  unobserve = () => undefined;
  disconnect = () => undefined;
}
