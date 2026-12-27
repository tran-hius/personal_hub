/** Chấm màu đứng trước một nhãn. */
export const Dot = ({ color = 'currentColor' }: { color?: string | undefined }) => (
  <span
    aria-hidden="true"
    className="inline-block size-2 shrink-0 rounded-full"
    style={{ backgroundColor: color }}
  />
);
