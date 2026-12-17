export const STICKY_COLORS = ["yellow", "green", "blue", "pink"] as const;

export type StickyColor = (typeof STICKY_COLORS)[number];

export interface StickyItem {
  id: string;
  text: string;
  createdAt: number;
  pinned: boolean;
  color?: StickyColor;
}

export interface StickyStoreSnapshot {
  items: StickyItem[];
}
