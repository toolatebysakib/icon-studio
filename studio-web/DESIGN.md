# Icon Studio redesign: one-page plan

**Who and what for.** People who need one good app icon, favicon or video title icon now, and are not icon designers. Second: people who make sets of icons for video (DaVinci Resolve) and want the same look on many.

**The three ideas that make it memorable**
1. *Say what it is for.* The first screen asks what the app is about and answers with finished icons, not a blank canvas. Tap one, change it if you like, export. Three clicks.
2. *Every option is shown on your own icon.* Shapes, materials, backgrounds and looks are not words or toggles. Each one is a small live picture of your icon with that option applied.
3. *The room takes the icon's colour.* The stage is a photo studio sweep lit by the icon itself. The rest of the interface is plain ink and paper, and the accent colour comes from your icon, so the tool never competes with the work.

**Layout, desktop.** Left: library or looks. Centre: the stage, full height, with the icon you drag, scale and turn directly. Right: four groups (Shape, Background, Symbol, Light). Below the stage: a switch between Canvas, Phone, Dock, Browser and Sizes, then the strip of icons in the project. One top bar: name, saved state, undo, search (Ctrl K), Shuffle, Export.

**Layout, phone.** The icon stays on screen in the top part. Five tools in a bar at the thumb: Icons, Looks, Colour, Shape, Light. The chosen tool opens under the icon, never over it. Pinch and drag on the icon. Export is always top right, Shuffle floats at the edge of the stage.

**Type.** Familjen Grotesk for everything: narrow, slightly odd, clear at 14px, strong at 56px. Tabular numbers for values.

**Colour.** Cool paper and graphite, light and dark. No brand accent; `--acc` is computed from the icon and corrected until it is readable.

**Motion.** Icons change by a short settle (180 ms). Shuffle turns the tile over once. Nothing moves with reduced motion.

**Output.** One renderer makes the preview, thumbnails and files, so they cannot drift apart. After each export the file is decoded and compared with the preview, and the result is shown.

**Library.** 382,085 icons are cut into about 3,800 small files so a search result loads in tens of kilobytes instead of megabytes. Search runs in a worker with spelling tolerance, related words and some Bangla words.

**Dropped.** The announcement card, the zoom percentage row, the second tab bar in the inspector, the Theme and Looks buttons in the header (now in search and settings), "tap adds a new icon" as the only behaviour (now swap or add).

**Kept.** Saved workspace, looks, favourites, theme and shortcut (same storage keys and formats; new style fields are ignored safely by the old editor and desktop app), `.iconstudio` and `.iconlooks` files, batch style, batch rename, background removal, PNG/SVG/ZIP export, Resolve script and Windows app downloads, collection licences.

**Desktop app.** It keeps the Rust editor and its signed update feed, which stay on the site untouched. This front end is a separate folder.
