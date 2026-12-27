import AnimatedCount from './react-bits/count-up.tsx';

/** Một con số chạy lên khi hiện ra, và chạy tiếp từ số cũ khi đổi. Hiệu ứng là của React Bits. */
export const CountUp = ({ to }: { to: number }) => (
  <AnimatedCount to={to} duration={1.2} separator="," />
);
