export type Page = { page: number; pageSize: number };
export type PageOf<T> = { items: T[]; total: number };
