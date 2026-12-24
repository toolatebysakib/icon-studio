# Progress
- New web front end in `studio-web/` (Preact). `npm run build` writes `dist/`; `npm run art` writes `dist/art/`.
- Deploy = copy of the live Pages files (app/, app-release*.json, library/, models/, ai-runtime/, licenses/, pkg/, starter.json) + `dist/`. Never deploy `dist/` alone: the desktop app updates itself from those files.
- Rollback: Pages project iconeditor, deployment starting 14beccab (Rust editor with fixes); fbfb5389-250f-43e8-b6f9-4025c2db0d53 (before all work).
- State: first build runs locally. Next: review rounds, end to end tests, stage 1 deploy.
