import * as vscode from "vscode";
import { ClipboardStore } from "./clipboardStore";
import { STICKY_COLORS, StickyColor } from "./types";

export class PasteBoardPanelProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = "pasteBoard.panel";

  private view?: vscode.WebviewView;
  private onDidChange?: () => void;
  private visibleIds: string[] = [];
  private visibleReady = false;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly store: ClipboardStore,
    private readonly onPaste: (text: string) => Promise<void>,
    private readonly onCopy: (text: string) => Promise<void>,
    private readonly onDelete: (id: string) => Promise<void>,
    private readonly onClear: () => Promise<void>
  ) {}

  setOnDidChange(listener: () => void): void {
    this.onDidChange = listener;
  }

  getItemByNumber(number: number): { id: string; text: string } | undefined {
    const ids = this.visibleReady ? this.visibleIds : this.store.getAll().map((item) => item.id);
    const id = ids[number - 1];
    if (!id) {
      return undefined;
    }
    return this.store.getAll().find((item) => item.id === id);
  }

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ): void {
    this.view = webviewView;
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this.extensionUri],
    };
    webviewView.webview.html = this.getHtml(webviewView.webview);
    webviewView.onDidDispose(() => {
      this.view = undefined;
      this.visibleIds = [];
      this.visibleReady = false;
    });

    webviewView.webview.onDidReceiveMessage(async (message) => {
      switch (message.type) {
        case "ready":
          this.refresh();
          break;
        case "visible":
          this.visibleIds = Array.isArray(message.ids) ? message.ids : [];
          this.visibleReady = true;
          break;
        case "paste": {
          const item = this.store.getAll().find((entry) => entry.id === message.id);
          if (item) {
            await this.onPaste(item.text);
          }
          break;
        }
        case "copy": {
          const item = this.store.getAll().find((entry) => entry.id === message.id);
          if (item) {
            await this.onCopy(item.text);
          }
          break;
        }
        case "pin":
          await this.store.togglePin(message.id);
          this.refresh();
          break;
        case "color":
          await this.store.cycleColor(message.id);
          this.refresh();
          break;
        case "paint": {
          const color = message.color as StickyColor;
          if (!STICKY_COLORS.includes(color)) {
            vscode.window.showWarningMessage("Pick yellow, green, blue, or pink to paint the notes on screen.");
            break;
          }
          const ids = Array.isArray(message.ids) ? message.ids : this.visibleIds;
          if (!ids.length) {
            vscode.window.showInformationMessage("No notes on screen to paint.");
            break;
          }
          const changed = await this.store.setColorForIds(ids, color);
          this.refresh();
          if (!changed) {
            vscode.window.setStatusBarMessage("Those notes already have that color", 1500);
          } else {
            vscode.window.setStatusBarMessage(
              changed === 1 ? "Painted 1 note" : `Painted ${changed} notes`,
              1500
            );
          }
          break;
        }
        case "delete":
          await this.onDelete(message.id);
          break;
        case "clear":
          await this.onClear();
          break;
        case "capture":
          vscode.commands.executeCommand("pasteBoard.capture");
          break;
      }
    });
  }

  refresh(): void {
    this.onDidChange?.();
    if (!this.view) {
      return;
    }
    const items = this.store.getAll();
    this.view.webview.postMessage({ type: "items", items });
  }

  private getHtml(webview: vscode.Webview): string {
    const nonce = getNonce();
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PasteBoard</title>
  <style>
    :root {
      --bg: var(--vscode-sideBar-background);
      --fg: var(--vscode-foreground);
      --muted: var(--vscode-descriptionForeground);
      --border: var(--vscode-panel-border);
      --input-bg: var(--vscode-input-background);
      --input-fg: var(--vscode-input-foreground);
      --btn-bg: var(--vscode-button-background);
      --btn-fg: var(--vscode-button-foreground);
      --btn-hover: var(--vscode-button-hoverBackground);
      --card: #f6e58d;
      --card-pinned: #ffeaa7;
      --card-ink: #2d3436;
    }
    body {
      margin: 0;
      padding: 10px;
      font-family: var(--vscode-font-family);
      color: var(--fg);
      background: var(--bg);
    }
    .toolbar {
      display: flex;
      gap: 6px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }
    input[type="search"] {
      flex: 1;
      min-width: 120px;
      padding: 6px 8px;
      border: 1px solid var(--border);
      border-radius: 4px;
      background: var(--input-bg);
      color: var(--input-fg);
    }
    button {
      border: none;
      border-radius: 4px;
      padding: 6px 10px;
      cursor: pointer;
      background: var(--btn-bg);
      color: var(--btn-fg);
    }
    button:hover { background: var(--btn-hover); }
    button.ghost {
      background: transparent;
      color: var(--fg);
      border: 1px solid var(--border);
    }
    .hint {
      color: var(--muted);
      font-size: 12px;
      margin-bottom: 10px;
      line-height: 1.4;
    }
    .list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .note {
      background: var(--card);
      color: var(--card-ink);
      border-radius: 4px;
      padding: 10px;
      box-shadow: 2px 2px 0 rgba(0,0,0,0.08);
      position: relative;
    }
    .note.pinned {
      background: var(--card-pinned);
      outline: 2px solid #fdcb6e;
    }
    .note.green { background: #b8e994; }
    .note.blue { background: #81ecec; }
    .note.pink { background: #fab1a0; }
    .note.green.pinned, .note.blue.pinned, .note.pink.pinned { outline-color: rgba(0,0,0,0.25); }
    .num {
      display: inline-block;
      min-width: 22px;
      margin-bottom: 6px;
      font-size: 11px;
      font-weight: 700;
      color: #636e72;
    }
    .filters {
      display: flex;
      gap: 6px;
      margin-bottom: 10px;
      align-items: center;
    }
    .paint-row {
      display: flex;
      gap: 6px;
      margin-bottom: 10px;
      align-items: center;
    }
    .paint-label {
      font-size: 11px;
      color: var(--muted);
      margin-right: 2px;
    }
    .chip {
      width: 18px;
      height: 18px;
      padding: 0;
      border-radius: 50%;
      border: 2px solid transparent;
      background: #dfe6e9;
    }
    .chip.yellow { background: #f6e58d; }
    .chip.green { background: #b8e994; }
    .chip.blue { background: #81ecec; }
    .chip.pink { background: #fab1a0; }
    .chip.on { border-color: var(--fg); }
    .dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 1px solid rgba(0,0,0,0.25);
      padding: 0;
      background: #f6e58d;
    }
    .dot.green { background: #6ab04c; }
    .dot.blue { background: #0984e3; }
    .dot.pink { background: #e17055; }
    .dot.yellow { background: #f9ca24; }
    .note-text {
      white-space: pre-wrap;
      word-break: break-word;
      font-size: 12.5px;
      line-height: 1.45;
      max-height: 140px;
      overflow: auto;
      margin-bottom: 8px;
      cursor: pointer;
    }
    .meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      color: #636e72;
    }
    .actions {
      display: flex;
      gap: 4px;
      flex-wrap: wrap;
    }
    .actions button {
      padding: 3px 7px;
      font-size: 11px;
      background: rgba(0,0,0,0.12);
      color: var(--card-ink);
    }
    .actions button:hover { background: rgba(0,0,0,0.2); }
    .empty {
      color: var(--muted);
      text-align: center;
      padding: 24px 8px;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <input id="search" type="search" placeholder="Find a note..." />
    <button id="capture" title="Save what's on the clipboard right now">Save</button>
    <button id="clear" class="ghost" title="Remove everything that isn't pinned">Clear</button>
  </div>
  <div class="filters" id="filters">
    <button class="chip on" data-filter="all" title="All colors"></button>
    <button class="chip yellow" data-filter="yellow" title="Yellow"></button>
    <button class="chip green" data-filter="green" title="Green"></button>
    <button class="chip blue" data-filter="blue" title="Blue"></button>
    <button class="chip pink" data-filter="pink" title="Pink"></button>
  </div>
  <div class="paint-row" id="paintRow">
    <span class="paint-label">Paint visible</span>
    <button class="chip yellow" data-paint="yellow" title="Paint visible notes yellow"></button>
    <button class="chip green" data-paint="green" title="Paint visible notes green"></button>
    <button class="chip blue" data-paint="blue" title="Paint visible notes blue"></button>
    <button class="chip pink" data-paint="pink" title="Paint visible notes pink"></button>
  </div>
  <div class="hint">Click a note to paste. Notes are numbered. Ctrl+Alt+1 pastes #1, up through Ctrl+Alt+9. Filter with the first color row. Paint visible colors every note you can see.</div>
  <div id="list" class="list"></div>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    let items = [];
    let colorFilter = 'all';
    const list = document.getElementById('list');
    const search = document.getElementById('search');
    const filters = document.getElementById('filters');
    const paintRow = document.getElementById('paintRow');

    function formatTime(ts) {
      try {
        return new Date(ts).toLocaleString();
      } catch {
        return '';
      }
    }

    function preview(text) {
      return text.length > 500 ? text.slice(0, 500) + '…' : text;
    }

    function noteColor(item) {
      return item.color || 'yellow';
    }

    function render() {
      const q = (search.value || '').toLowerCase().trim();
      const filtered = items.filter(i => {
        const matchesText = !q || i.text.toLowerCase().includes(q);
        const matchesColor = colorFilter === 'all' || noteColor(i) === colorFilter;
        return matchesText && matchesColor;
      });
      vscode.postMessage({ type: 'visible', ids: filtered.map(i => i.id) });
      if (!filtered.length) {
        list.innerHTML = '<div class="empty">Nothing here yet. Copy some text, or hit Save.</div>';
        return;
      }
      list.innerHTML = filtered.map((item, index) => {
        const color = noteColor(item);
        const pinnedClass = item.pinned ? ' pinned' : '';
        const pinLabel = item.pinned ? 'Unpin' : 'Pin';
        return '<div class="note ' + color + pinnedClass + '" data-id="' + item.id + '">' +
          '<div class="num">#' + (index + 1) + '</div>' +
          '<div class="note-text" data-action="paste" title="Click to paste into your editor">' + escapeHtml(preview(item.text)) + '</div>' +
          '<div class="meta"><span>' + formatTime(item.createdAt) + '</span>' +
          '<div class="actions">' +
          '<button class="dot ' + color + '" data-action="color" title="Change color"></button>' +
          '<button data-action="copy">Copy</button>' +
          '<button data-action="pin">' + pinLabel + '</button>' +
          '<button data-action="delete">Remove</button>' +
          '</div></div></div>';
      }).join('');
    }

    function escapeHtml(value) {
      return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    list.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const note = target.closest('.note');
      if (!note) return;
      const id = note.getAttribute('data-id');
      const actionEl = target.closest('[data-action]');
      const action = actionEl ? actionEl.getAttribute('data-action') : 'paste';
      if (!id || !action) return;
      vscode.postMessage({ type: action, id });
    });

    filters.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const filter = target.getAttribute('data-filter');
      if (!filter) return;
      colorFilter = filter;
      filters.querySelectorAll('.chip').forEach((chip) => chip.classList.remove('on'));
      target.classList.add('on');
      render();
    });

    search.addEventListener('input', render);
    document.getElementById('capture').addEventListener('click', () => vscode.postMessage({ type: 'capture' }));
    document.getElementById('clear').addEventListener('click', () => vscode.postMessage({ type: 'clear' }));
    paintRow.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const color = target.getAttribute('data-paint');
      if (!color) return;
      const q = (search.value || '').toLowerCase().trim();
      const ids = items.filter(i => {
        const matchesText = !q || i.text.toLowerCase().includes(q);
        const matchesColor = colorFilter === 'all' || noteColor(i) === colorFilter;
        return matchesText && matchesColor;
      }).map(i => i.id);
      vscode.postMessage({ type: 'paint', color, ids });
      colorFilter = 'all';
      filters.querySelectorAll('.chip').forEach((chip) => chip.classList.remove('on'));
      const allChip = filters.querySelector('[data-filter="all"]');
      if (allChip) allChip.classList.add('on');
    });

    window.addEventListener('message', (event) => {
      const message = event.data;
      if (message.type === 'items') {
        items = message.items || [];
        render();
      }
    });

    vscode.postMessage({ type: 'ready' });
  </script>
</body>
</html>`;
  }
}

function getNonce(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let value = "";
  for (let i = 0; i < 32; i++) {
    value += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return value;
}
