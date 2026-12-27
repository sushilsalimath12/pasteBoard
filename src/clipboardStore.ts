import * as vscode from "vscode";
import { STICKY_COLORS, StickyColor, StickyItem, StickyStoreSnapshot } from "./types";

const STORAGE_KEY = "pasteBoard.items";

export class ClipboardStore {
  constructor(private readonly context: vscode.ExtensionContext) {}

  getAll(): StickyItem[] {
    const raw = this.context.globalState.get<StickyStoreSnapshot>(STORAGE_KEY);
    return raw?.items ?? [];
  }

  getLatest(): StickyItem | undefined {
    return this.getAll().reduce<StickyItem | undefined>((latest, item) => {
      if (!latest || item.createdAt > latest.createdAt) {
        return item;
      }
      return latest;
    }, undefined);
  }

  async save(items: StickyItem[]): Promise<void> {
    await this.context.globalState.update(STORAGE_KEY, { items } satisfies StickyStoreSnapshot);
  }

  async addText(text: string, maxItems: number): Promise<StickyItem | undefined> {
    const trimmed = text.trimEnd();
    if (!trimmed.trim()) {
      return undefined;
    }

    const items = this.getAll();
    const existing = items.find((item) => item.text === trimmed);
    if (existing) {
      existing.createdAt = Date.now();
      const rest = items.filter((item) => item.id !== existing.id);
      const next = this.enforceLimit([existing, ...rest], maxItems);
      await this.save(next);
      return existing;
    }

    const created: StickyItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      text: trimmed,
      createdAt: Date.now(),
      pinned: false,
    };

    const next = this.enforceLimit([created, ...items], maxItems);
    await this.save(next);
    return created;
  }

  async cycleColor(id: string): Promise<void> {
    const items = this.getAll().map((item) => {
      if (item.id !== id) {
        return item;
      }
      return { ...item, color: nextColor(item.color) };
    });
    await this.save(items);
  }

  async setColorForIds(ids: string[], color: StickyColor): Promise<number> {
    const idSet = new Set(ids);
    let changed = 0;
    const items = this.getAll().map((item) => {
      if (!idSet.has(item.id) || item.color === color) {
        return item;
      }
      changed += 1;
      return { ...item, color };
    });
    await this.save(items);
    return changed;
  }

  async togglePin(id: string): Promise<void> {
    const items = this.getAll().map((item) =>
      item.id === id ? { ...item, pinned: !item.pinned } : item
    );
    await this.save(items);
  }

  async remove(id: string): Promise<StickyItem | undefined> {
    const items = this.getAll();
    const removed = items.find((item) => item.id === id);
    if (!removed) {
      return undefined;
    }
    await this.save(items.filter((item) => item.id !== id));
    return removed;
  }

  async clearUnpinned(maxItems: number): Promise<StickyItem[]> {
    const items = this.getAll();
    const removed = items.filter((item) => !item.pinned);
    const pinned = items.filter((item) => item.pinned);
    await this.save(this.enforceLimit(pinned, maxItems));
    return removed;
  }

  async restoreItems(restored: StickyItem[], maxItems: number): Promise<void> {
    if (!restored.length) {
      return;
    }
    const current = this.getAll();
    const currentIds = new Set(current.map((item) => item.id));
    const missing = restored.filter((item) => !currentIds.has(item.id));
    if (!missing.length) {
      return;
    }
    const preferIds = new Set(missing.map((item) => item.id));
    await this.save(this.enforceLimit([...missing, ...current], maxItems, preferIds));
  }

  private enforceLimit(items: StickyItem[], maxItems: number, preferIds?: Set<string>): StickyItem[] {
    const pinned = items.filter((item) => item.pinned);
    const unpinned = items
      .filter((item) => !item.pinned)
      .sort((a, b) => {
        const aPreferred = preferIds?.has(a.id) ? 1 : 0;
        const bPreferred = preferIds?.has(b.id) ? 1 : 0;
        if (aPreferred !== bPreferred) {
          return bPreferred - aPreferred;
        }
        return b.createdAt - a.createdAt;
      });

    const room = Math.max(0, maxItems - pinned.length);
    return [...pinned, ...unpinned.slice(0, room)].sort((a, b) => {
      if (a.pinned !== b.pinned) {
        return a.pinned ? -1 : 1;
      }
      return b.createdAt - a.createdAt;
    });
  }
}

function nextColor(current: StickyColor | undefined): StickyColor {
  const index = STICKY_COLORS.indexOf(current ?? "yellow");
  return STICKY_COLORS[(index + 1) % STICKY_COLORS.length];
}
