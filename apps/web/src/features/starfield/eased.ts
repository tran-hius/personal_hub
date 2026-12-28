/** Phần đi được trong `seconds` giây của một chuyển động chậm dần. */
export const eased = (seconds: number, rate: number): number => 1 - Math.exp(-seconds * rate);
