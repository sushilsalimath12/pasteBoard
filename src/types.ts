export interface StickyItem {
  id: string;
  text: string;
  createdAt: number;
  pinned: boolean;
}

export interface StickyStoreSnapshot {
  items: StickyItem[];
}
