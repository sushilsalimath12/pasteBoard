# PasteBoard

Sticky clipboard history for **Cursor** and **VS Code**.

Copies you make while the editor is focused are saved as sticky notes. Pin important ones, search, then click to paste into your editor.

**Author:** Sushil Salimath (`sushilsalimath`)

<!-- After you add safe screenshots under media/, uncomment these lines:
![PasteBoard board](media/02-open-board.png)
![Sticky notes](media/03-sticky-notes.png)
-->

---

## Install (for users)

### Option A — From the Marketplace (after publish)

1. Open **Cursor** or **VS Code**
2. Open Extensions: `Ctrl+Shift+X` (Mac: `Cmd+Shift+X`)
3. Search for **PasteBoard**
4. Click **Install**
5. Reload if prompted

Extension id: `sushilsalimath.pasteboard`

<!-- ![Install PasteBoard](media/01-install.png) -->

### Option B — From a `.vsix` file (before / without Marketplace)

1. Download `pasteboard-0.1.0.vsix` (or the latest release)
2. In Cursor/VS Code open Extensions (`Ctrl+Shift+X`)
3. Click the `...` menu at the top of the Extensions view
4. Choose **Install from VSIX...**
5. Select the `.vsix` file
6. Click **Reload** when asked

---

## Launch / open PasteBoard

Any of these:

| Action | Windows / Linux | Mac |
|---|---|---|
| Open PasteBoard | `Ctrl+Alt+V` | `Cmd+Alt+V` |
| Capture clipboard now | `Ctrl+Alt+C` | `Cmd+Alt+C` |
| Paste latest item | `Ctrl+Alt+Shift+V` | `Cmd+Alt+Shift+V` |

Or:

1. Click the **PasteBoard** (sticky notes) icon in the left **Activity Bar**
2. Or press `Ctrl+Shift+P` → run **PasteBoard: Open**

---

## How to use

1. Keep Cursor/VS Code focused
2. Copy text as usual (`Ctrl+C` / `Cmd+C`)
3. Open PasteBoard — your copy appears as a sticky note
4. Click a sticky to paste it into the active editor
5. Use **Pin** to keep important items, **Search** to find older ones, **Delete** to remove

<!-- ![Paste into editor](media/04-paste-demo.png) -->

**Note:** PasteBoard only sees clipboard changes while Cursor/VS Code is focused. It does not replace the Windows system clipboard history (`Win+V`).

---

## Settings

Open Settings and search for `PasteBoard`:

| Setting | Default | Meaning |
|---|---|---|
| `pasteBoard.maxItems` | `25` | Max items kept (pinned are always kept) |
| `pasteBoard.pollIntervalMs` | `1000` | How often clipboard is checked |
| `pasteBoard.autoCapture` | `true` | Auto-save copies while focused |

---

## Privacy

- Clipboard text is stored **only on your own computer** (editor local storage)
- Nothing is uploaded to a server
- Other users get their **own** separate history — nobody shares your copies

---

## Works for everyone?

Yes. PasteBoard is a normal Cursor/VS Code extension. It does **not** depend on:

- the author’s PC, folders, or Cursor chat/agent history
- any company/client project
- any special local setup beyond Cursor or VS Code

Anyone who installs it gets the same features on their machine.

---

## Screenshots vs video

- **Screenshots in this README** are best for Marketplace (fast to scan, work offline on the store page)
- A **short 10–20s video** is optional — upload to YouTube and link here; do not put large video files in the extension package
- Capture rules (author only): see `media/SCREENSHOTS.md` — never include client/company code or paths

---

## For publishers / developers

```powershell
npm install
npm run compile
npm run package
```

Then publish with your personal Marketplace publisher:

```powershell
npx vsce login sushilsalimath
npx vsce publish
```

Press **F5** in this project folder to test in an Extension Development Host window.

## License

MIT © Sushil Salimath
