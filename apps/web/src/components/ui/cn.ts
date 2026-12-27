import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Ghép class của Tailwind, class đứng sau thắng khi trùng thuộc tính. */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
