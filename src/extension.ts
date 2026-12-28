import * as vscode from "vscode";
import { ClipboardStore } from "./clipboardStore";
import { PasteBoardPanelProvider } from "./panelProvider";
import { StickyItem } from "./types";
import { looksLikeSecret } from "./secretGuard";

let pollTimer: NodeJS.Timeout | undefined;
let lastClipboard = "";
let statusBar: vscode.StatusBarItem | undefined;
let lastRemoved: StickyItem[] | undefined;

export function activate(context: vscode.ExtensionContext): void {
  const store = new ClipboardStore(context);

  const provider = new PasteBoardPanelProvider(
    context.extensionUri,
    store,
    async (text) => {
      const editor = vscode.window.activeTextEditor;
      if (editor) {
        await editor.edit((editBuilder) => {
          if (editor.selection.isEmpty) {
            editBuilder.insert(editor.selection.active, text);
          } else {
            editBuilder.replace(editor.selection, text);
          }
        });
      } else {
        await vscode.env.clipboard.writeText(text);
        vscode.window.showInformationMessage("No editor open, so I copied it to your clipboard instead.");
      }
    },
    async (text) => {
      await vscode.env.clipboard.writeText(text);
      lastClipboard = text;
      vscode.window.setStatusBarMessage("Copied", 1500);
    },
    async (id) => {
      await deleteNote(store, provider, id);
    },
    async () => {
      await clearNotes(store, provider);
    }
  );

  statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBar.command = "pasteBoard.open";
  statusBar.tooltip = "Open PasteBoard";
  statusBar.show();
  provider.setOnDidChange(() => updateStatusBar(store));
  context.subscriptions.push(statusBar);
  updateStatusBar(store);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(PasteBoardPanelProvider.viewType, provider)
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("pasteBoard.open", async () => {
      await vscode.commands.executeCommand("pasteBoard.panel.focus");
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("pasteBoard.capture", async () => {
      const text = await vscode.env.clipboard.readText();
      if (!text.trim()) {
        vscode.window.showWarningMessage("Clipboard's empty — copy something first.");
        return;
      }
      if (shouldSkipSecret(text)) {
        vscode.window.showWarningMessage("That looks like a password or key, so I left it off the board.");
        return;
      }
      const created = await saveToBoard(store, provider, text);
      if (!created) {
        vscode.window.showWarningMessage("Clipboard's empty — copy something first.");
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("pasteBoard.captureSelection", async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor || editor.selection.isEmpty) {
        vscode.window.showWarningMessage("Select some text first, then try again.");
        return;
      }
      const text = editor.document.getText(editor.selection);
      if (!text.trim()) {
        vscode.window.showWarningMessage("That selection was empty.");
        return;
      }
      if (shouldSkipSecret(text)) {
        vscode.window.showWarningMessage("That looks like a password or key, so I left it off the board.");
        return;
      }
      const created = await saveToBoard(store, provider, text);
      if (!created) {
        vscode.window.showWarningMessage("That selection was empty.");
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("pasteBoard.clear", async () => {
      await clearNotes(store, provider);
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("pasteBoard.undo", async () => {
      await undoLastRemove(store, provider);
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("pasteBoard.pasteLatest", async () => {
      const latest = store.getLatest();
      if (!latest) {
        vscode.window.showWarningMessage("Nothing on the board yet.");
        return;
      }
      await pasteText(latest.text);
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("pasteBoard.pasteByIndex", async (index?: number) => {
      const number = typeof index === "number" ? index : 0;
      const item = provider.getItemByNumber(number);
      if (!item) {
        vscode.window.showWarningMessage(`No note #${number} on the board.`);
        return;
      }
      await pasteText(item.text);
    })
  );

  void bootstrapClipboard(store, provider);
  startPolling(store, provider);
  void showWelcomeTip(context);

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration("pasteBoard")) {
        stopPolling();
        startPolling(store, provider);
      }
    })
  );

  context.subscriptions.push({
    dispose: () => stopPolling(),
  });
}

export function deactivate(): void {
  stopPolling();
  statusBar?.dispose();
  statusBar = undefined;
}

async function bootstrapClipboard(store: ClipboardStore, provider: PasteBoardPanelProvider): Promise<void> {
  try {
    lastClipboard = await vscode.env.clipboard.readText();
  } catch {
    lastClipboard = "";
  }
  provider.refresh();
}

function startPolling(store: ClipboardStore, provider: PasteBoardPanelProvider): void {
  stopPolling();
  const config = vscode.workspace.getConfiguration("pasteBoard");
  const autoCapture = config.get<boolean>("autoCapture", true);
  if (!autoCapture) {
    return;
  }

  const interval = config.get<number>("pollIntervalMs", 1000);
  pollTimer = setInterval(() => {
    void pollClipboard(store, provider);
  }, interval);
}

function stopPolling(): void {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = undefined;
  }
}

async function pollClipboard(store: ClipboardStore, provider: PasteBoardPanelProvider): Promise<void> {
  if (!vscode.window.state.focused) {
    return;
  }

  try {
    const text = await vscode.env.clipboard.readText();
    if (!text || text === lastClipboard) {
      return;
    }
    lastClipboard = text;
    if (shouldSkipSecret(text)) {
      return;
    }
    const created = await store.addText(text, getMaxItems());
    if (created) {
      provider.refresh();
    }
  } catch {
  }
}

function getMaxItems(): number {
  return vscode.workspace.getConfiguration("pasteBoard").get<number>("maxItems", 25);
}

function shouldSkipSecret(text: string): boolean {
  const skipSecrets = vscode.workspace.getConfiguration("pasteBoard").get<boolean>("skipSecrets", true);
  return skipSecrets && looksLikeSecret(text);
}

async function pasteText(text: string): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    await vscode.env.clipboard.writeText(text);
    vscode.window.showInformationMessage("No editor open, so I copied it to your clipboard instead.");
    return;
  }
  await editor.edit((editBuilder) => {
    if (editor.selection.isEmpty) {
      editBuilder.insert(editor.selection.active, text);
    } else {
      editBuilder.replace(editor.selection, text);
    }
  });
}

function updateStatusBar(store: ClipboardStore): void {
  if (!statusBar) {
    return;
  }
  const count = store.getAll().length;
  statusBar.text = count ? `$(note) PasteBoard ${count}` : "$(note) PasteBoard";
  statusBar.tooltip = count
    ? `${count} note${count === 1 ? "" : "s"} — click to open PasteBoard`
    : "Open PasteBoard";
}

async function deleteNote(
  store: ClipboardStore,
  provider: PasteBoardPanelProvider,
  id: string
): Promise<void> {
  const removed = await store.remove(id);
  provider.refresh();
  if (!removed) {
    return;
  }
  await offerUndo(store, provider, [removed], "Note removed.");
}

async function clearNotes(store: ClipboardStore, provider: PasteBoardPanelProvider): Promise<void> {
  const removed = await store.clearUnpinned(getMaxItems());
  provider.refresh();
  if (!removed.length) {
    vscode.window.showInformationMessage("Nothing to clear. Pinned notes stay.");
    return;
  }
  const label = removed.length === 1 ? "1 note cleared." : `${removed.length} notes cleared.`;
  await offerUndo(store, provider, removed, label);
}

async function offerUndo(
  store: ClipboardStore,
  provider: PasteBoardPanelProvider,
  removed: StickyItem[],
  message: string
): Promise<void> {
  lastRemoved = removed;
  const pick = await vscode.window.showInformationMessage(message, "Undo");
  if (pick === "Undo") {
    await undoLastRemove(store, provider);
  }
}

async function undoLastRemove(
  store: ClipboardStore,
  provider: PasteBoardPanelProvider
): Promise<void> {
  if (!lastRemoved?.length) {
    vscode.window.showWarningMessage("Nothing to undo.");
    return;
  }
  await store.restoreItems(lastRemoved, getMaxItems());
  lastRemoved = undefined;
  provider.refresh();
  vscode.window.setStatusBarMessage("Restored", 1500);
}

async function saveToBoard(
  store: ClipboardStore,
  provider: PasteBoardPanelProvider,
  text: string
): Promise<boolean> {
  const created = await store.addText(text, getMaxItems());
  if (!created) {
    return false;
  }
  lastClipboard = created.text;
  provider.refresh();
  vscode.window.setStatusBarMessage("Saved to your board", 1500);
  return true;
}

async function showWelcomeTip(context: vscode.ExtensionContext): Promise<void> {
  const tipKey = "pasteBoard.welcomeTip.v3";
  if (context.globalState.get<boolean>(tipKey)) {
    return;
  }
  await context.globalState.update(tipKey, true);
  const isMac = process.platform === "darwin";
  const openKeys = isMac ? "Cmd+Alt+V" : "Ctrl+Alt+V";
  const selectionKeys = isMac ? "Cmd+Alt+S" : "Ctrl+Alt+S";
  const pasteKeys = isMac ? "Cmd+Alt+1" : "Ctrl+Alt+1";
  const pick = await vscode.window.showInformationMessage(
    `PasteBoard tip: select text → ${selectionKeys} (or right-click → Save Selection). Open board with ${openKeys}. Notes are numbered — ${pasteKeys} pastes #1.`,
    "Open board",
    "Got it"
  );
  if (pick === "Open board") {
    await vscode.commands.executeCommand("pasteBoard.open");
  }
}
