# Progress
- New web front end in `studio-web/` (Preact). `npm run build` writes `dist/`; `npm run art` writes `dist/art/`.
- Deploy = copy of the live Pages files (app/, app-release*.json, library/, models/, ai-runtime/, licenses/, pkg/, starter.json) + `dist/`. Never deploy `dist/` alone: the desktop app updates itself from those files.
- Rollback: Pages project iconeditor, 14beccab-d034-4456-b2ab-f4685282ea56 (Rust editor with fixes); fbfb5389-250f-43e8-b6f9-4025c2db0d53 (before all work).
- State: final version live, deployment f1d5173e-c6a5-408f-b796-35553c47969e. Three review rounds done.
