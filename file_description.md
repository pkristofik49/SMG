# Project file descriptions

Paths are relative to the project root. This inventory excludes `tests/`, any other directory named `tests`, and all files or directories whose names start with a dot. Keep it up to date when adding, removing, renaming, or changing the purpose of project files.

| File | Contents and purpose |
| --- | --- |
| [_config.yml](_config.yml) | GitHub Pages/Jekyll configuration: enables GitHub build metadata and excludes development files from the published site. |
| [AGENTS.md](AGENTS.md) | Repository instructions for code language, synchronized English/Czech documentation, and automatic application and service-worker versioning. |
| [commit.json](commit.json) | Release metadata template containing the application version and a GitHub Pages placeholder for the source commit ID, displayed in the footer. |
| [file_description.md](file_description.md) | This inventory of project files and their responsibilities. |
| [icons/apple-touch-icon.png](icons/apple-touch-icon.png) | 180 × 180 PNG application icon for Apple home-screen installation. |
| [icons/icon-192.png](icons/icon-192.png) | 192 × 192 PNG application icon declared in the PWA manifest. |
| [icons/icon-512.png](icons/icon-512.png) | 512 × 512 PNG application icon declared in the PWA manifest. |
| [icons/maskable-512.png](icons/maskable-512.png) | 512 × 512 maskable PNG icon with space for platforms to crop the installed application's icon. |
| [index.html](index.html) | SPA entry document: loads local scripts and styles, defines the Vue menu and 2048 templates, mounts other game components, and provides shared controls and footer. |
| [js/app.js](js/app.js) | Main Vue application: hash navigation, game menu summaries, 2048 state and animations, storage, localization, global preferences, keyboard/touch input, help, and expanded views. |
| [js/audio.js](js/audio.js) | Synthesizes movement, merge, and blocked-move effects with the Web Audio API; manages audio activation, muting, and active sounds. |
| [js/game-toolbar.js](js/game-toolbar.js) | Shared Vue toolbar with back-to-menu, new-game, fullscreen, and help buttons, including icons, tooltips, and accessible keyboard-shortcut descriptions. |
| [js/game2048.js](js/game2048.js) | Framework-independent 2048 rules: tile movement, merging, scoring, spawning, board checks, and movement data used by animations. |
| [js/kakuro-app.js](js/kakuro-app.js) | Kakuro Vue interface: variant selection, cell input, notes, conflicts, undo, completion dialogs, and separate saved progress for each variant. |
| [js/kakuro.js](js/kakuro.js) | Kakuro board definitions, sum and distinct-digit constraints, puzzle generation and solving, and saved-state validation. |
| [js/mahjong-app.js](js/mahjong-app.js) | Mahjong Vue interface, SVG tile frames and three artwork sets, layout selection, matching, hints, undo, removal animations, and persistence of current and legacy games. |
| [js/mahjong.js](js/mahjong.js) | Mahjong layouts and pure rules: free-tile detection, bounded standard tile inventories, flower/season matching, solvable deal generation, and validation of current and legacy saves. |
| [js/pwa.js](js/pwa.js) | Registers the service worker on HTTP/HTTPS, checks for updates, and leaves direct-file use functional without offline installation. |
| [js/reversi-app.js](js/reversi-app.js) | Reversi Vue interface with legal-move indicators, animated discs, computer/local modes, undo, result dialogs, shared controls, and saved games. |
| [js/reversi.js](js/reversi.js) | Pure Reversi rules: captures in eight directions, forced passes, scoring, game completion, saved-state validation, and a bounded computer search. |
| [js/speedy-clock.js](js/speedy-clock.js) | Monotonic countdown for 2048 speedy: initial time reserve, one-second move bonuses, pausing, resuming, and restoring remaining time. |
| [js/sudoku-app.js](js/sudoku-app.js) | Sudoku Vue interface: difficulty selection, number entry, notes, conflicts, undo, completion dialogs, elapsed solving time, best times, and saved progress. |
| [js/sudoku-clock.js](js/sudoku-clock.js) | Tracks active Sudoku solving time, excluding paused or closed intervals, and supports restoring accumulated time. |
| [js/sudoku.js](js/sudoku.js) | Framework-independent Sudoku constraints, conflict detection, backtracking solver, uniquely solvable puzzle generation, and saved-state validation. |
| [js/translations.js](js/translations.js) | Czech, English, German, Spanish, Japanese, and Arabic interface dictionaries; language metadata, plural forms, layout names, and legacy storage-key mappings. |
| [js/version.js](js/version.js) | Exposes the application version used in the footer; automatically updated when committing. |
| [manifest.webmanifest](manifest.webmanifest) | PWA installation metadata: application names, relative start URL and scope, standalone display, colors, and icon definitions. |
| [README.md](README.md) | English project documentation covering setup, games, controls, storage, localization, PWA behavior, versioning, deployment, and verification. |
| [README_CZ.md](README_CZ.md) | Czech counterpart of the English README, maintained with equivalent information. |
| [scripts/update-version.ps1](scripts/update-version.ps1) | PowerShell versioning script invoked by the Git pre-commit hook; increments the version from HEAD and stages matching updates to version.js, sw.js, and commit.json. |
| [styles.css](styles.css) | Shared application styling: responsive layouts, game boards, controls, dialogs, tile artwork, transitions, expanded views, and accessibility adjustments. |
| [sw.js](sw.js) | Service worker: precaches the versioned application shell, serves cached assets offline, and removes obsolete caches belonging to this application. |
| [themes.css](themes.css) | CSS variables and tile colors for the light, dark, green, red, and blue palettes. |
| [vendor/LICENSE.vue](vendor/LICENSE.vue) | MIT license and copyright notice for the bundled Vue distribution. |
| [vendor/vue.global.prod.js](vendor/vue.global.prod.js) | Locally bundled production build of Vue 3.5.45, used as the application's only external JavaScript dependency. |
