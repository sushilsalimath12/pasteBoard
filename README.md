# PasteBoard

**Sticky clipboard history for Cursor and VS Code.**

Copy once → keep it as a sticky note → pin what matters → search later → paste with a click.

Everything stays **on your machine**. Nothing is uploaded.

![PasteBoard board](media/02-open-board.png)

**Author:** Sushil Salimath (`sushilsalimath`)

**Install ID:** `sushilsalimath.pasteboard`

---

## Why PasteBoard?

- Stop re-copying the same snippet five times
- Pin the few notes you reuse all day
- Search older copies without leaving the editor
- Password-like and key-like copies stay off the board
- Works the same for every user — no special setup

![Sticky notes](media/03-sticky-notes.png)

---

## Install

### In Cursor (recommended)

1. Open **Extensions** (`Ctrl+Shift+X` / `Cmd+Shift+X`)
2. Search **PasteBoard**
3. Click **Install**
4. Reload if prompted

Or Command Palette → `ext install sushilsalimath.pasteboard`

Open VSX: [open-vsx.org/extension/sushilsalimath/pasteboard](https://open-vsx.org/extension/sushilsalimath/pasteboard)

![Install PasteBoard](media/01-install.png)

### From a `.vsix` file

1. Download the latest `pasteboard-*.vsix` release
2. Extensions → `...` → **Install from VSIX...**
3. Reload when asked

---

## Quick start

| Action | Windows / Linux | Mac |
|---|---|---|
| Open PasteBoard | `Ctrl+Alt+V` | `Cmd+Alt+V` |
| Capture clipboard now | `Ctrl+Alt+C` | `Cmd+Alt+C` |
| Save selection to board | `Ctrl+Alt+S` | `Cmd+Alt+S` |
| Paste latest copy | `Ctrl+Alt+Shift+V` | `Cmd+Alt+Shift+V` |
| Paste note #1 to #9 | `Ctrl+Alt+1` … `Ctrl+Alt+9` | `Cmd+Alt+1` … `Cmd+Alt+9` |

Or click the **PasteBoard** sticky-notes icon in the Activity Bar, or the **PasteBoard** count in the status bar.

1. Keep Cursor/VS Code focused
2. Copy text as usual — or select text and press `Ctrl+Alt+S` / right-click → **PasteBoard: Save Selection to Board**
3. Open PasteBoard — your copy appears as a sticky
4. Click a sticky to paste into the active editor, or press `Ctrl+Alt+Shift+V` to paste your most recent copy (pinned notes stay on top of the board and do not change this). Each sticky shows a number — `Ctrl+Alt+1` pastes #1, `Ctrl+Alt+2` pastes #2, up through 9. Search or color filter updates the numbers to match the notes you can see
5. Use **Pin**, **Search**, and **Remove** as needed. If you Remove or Clear by mistake, click **Undo** on the popup, or run **PasteBoard: Undo Last Remove or Clear**
6. Click the color dot on a sticky to tag it yellow, green, blue, or pink — then filter with the dots above the list. Use **Paint visible** to color every note currently on screen

![Paste into editor](media/04-paste-demo.png)

**Note:** PasteBoard only sees clipboard changes while Cursor/VS Code is focused. It does not replace system clipboard history (`Win+V` on Windows).

---

## Privacy

- Clipboard text is stored **only on your computer** (editor local storage)
- Nothing is sent to a server
- Other installs get their **own** history — nobody shares your copies
- Copies that look like passwords or API keys are left off the board by default

---

## Settings

Search Settings for `PasteBoard`:

| Setting | Default | Meaning |
|---|---|---|
| `pasteBoard.maxItems` | `25` | Max notes kept (pinned always stay) |
| `pasteBoard.pollIntervalMs` | `1000` | How often clipboard is checked |
| `pasteBoard.autoCapture` | `true` | Auto-save copies while focused |
| `pasteBoard.skipSecrets` | `true` | Leave password-like and key-like copies off the board |

---

## Feedback

If PasteBoard saves you time, a short rating on Open VSX helps others find it.

Issues and ideas: use your preferred contact on the Marketplace / Open VSX publisher page.

---

## For publishers / developers

```powershell
npm install
npm run compile
npm run package
```

```powershell
npx vsce login sushilsalimath
npx vsce publish --allow-missing-repository --no-dependencies
```

Press **F5** in this project folder to test in an Extension Development Host window.

## License

MIT © Sushil Salimath
