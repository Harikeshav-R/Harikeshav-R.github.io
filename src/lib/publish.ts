export interface Publishable {
  draft?: boolean;
  date: Date;
}

export const isPublished = (item: Publishable, now: Date): boolean =>
  !item.draft && item.date.getTime() <= now.getTime();

export const published = <T extends { data: Publishable }>(items: readonly T[], now: Date): T[] =>
  items.filter((i) => isPublished(i.data, now));
