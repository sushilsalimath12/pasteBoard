# PasteBoard screenshots — capture rules

## Do use
- A Cursor/VS Code window opened **only** on this folder: `clipboard-stickies` / PasteBoard project
- An empty `Untitled` text file (type a few harmless words like `hello` / `invoice total`)
- PasteBoard sidebar (Board view), Capture button, sticky notes
- Extensions search result for “PasteBoard” (after publish)
- Command Palette showing `PasteBoard: Open`

## Never include
- Stryker, SIT, Salesforce org names, or any client repo path
- Client Apex/LWC/metadata, usernames, emails, or internal tickets
- Your work Microsoft account, Teams, Outlook, or VPN UI
- Real secrets, passwords, tokens, customer names, or PHI
- Windows title bar / Explorer path that shows `SIT Reopos` or company folders

## Recommended set (3–5 images)

| File | What to show |
|---|---|
| `01-install.png` | Extensions → PasteBoard → Install |
| `02-open-board.png` | PasteBoard Board panel open (empty or demo stickies only) |
| `03-sticky-notes.png` | 2–3 fake stickies (`hello`, `meeting notes`, `API key placeholder`) |
| `04-paste-demo.png` | Click sticky → text pasted into Untitled editor |
| `05-shortcuts.png` | Optional: Command Palette with PasteBoard commands |

## How to capture safely (Windows)

1. Close any window that has client code open
2. File → Open Folder → this PasteBoard project only  
   (or Extension Development Host / clean window)
3. Create **Untitled-1** and type only demo text
4. Open PasteBoard (`Ctrl+Alt+V`)
5. Snipping Tool → capture only the editor area you need
6. Save into `media/` with the names above
7. Before publishing, zoom each image and confirm no client path/text is visible

## Video (optional)

- Prefer **screenshots in README** for Marketplace
- If you add a video: max ~10–20 seconds, upload to **YouTube (unlisted/public)**, link in README
- Same rules: no client code, no company folder paths in the recording
- Do not commit large video files into the extension repo

## Marketplace tip

Keep images under ~1 MB each. Crop tightly. Dark theme is fine if text is readable.
