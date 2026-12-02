# Todo — iOS-style glassmorphism

A todo app that looks and feels like an iOS app: frosted-glass cards and bottom sheets over a soft
gradient wallpaper, large titles, swipe actions, and light/dark following the system setting.
It is a React + TypeScript web app (PWA) you can install on an iPhone's home screen.

## Features

- **Lists**: smart lists *Today* (due today or overdue), *Scheduled*, *All* and *Flagged*, plus your own
  coloured lists (rename, recolour, delete in **Edit**).
- **Tasks**: title, notes, due date and time, priority (`!`, `!!`, `!!!`), flag, list.
- Tap the circle to complete (the tick shows briefly before the task hides; tap again to undo),
  tap the row to edit, swipe left to **Flag** or **Delete**. **Show Completed** reveals finished tasks.
- **Search** across all lists by title and notes.
- Saved on the device only (`localStorage`, key `todo.v1`). No account, no sync: clearing Safari's
  website data deletes the tasks.
- Works offline once installed.

## Run

Requires Node 18+.

```sh
npm install
npm run dev        # http://localhost:5173 (also on your LAN, see the "Network" URL)
npm test           # unit and component tests (Vitest)
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
npm run lint
```

`npm run dev` and `npm run build` first run `npm run icons`, which draws the PNG app icons into
`public/icons/` (they are generated, so they are not committed).

## Install on an iPhone

1. Serve the production build over **HTTPS** (needed for the offline service worker), e.g. deploy
   `dist/` to any static host. For a quick look on the same Wi-Fi, `npm run preview` and open the
   "Network" URL in Safari (works, but offline mode needs HTTPS).
2. In Safari tap **Share → Add to Home Screen**.
3. Open it from the home screen: it runs full screen with a translucent status bar.

## Project layout

```
src/
  store/        types, pure reducer, selectors (smart lists, sorting, search), storage, useTodos()
  ui/           glass design system: Wallpaper, GlassCard, GlassSheet, NavBar, LargeTitle, Screen,
                Checkbox, Switch, SwipeRow, SearchField, Toolbar, icons
  components/   TaskRow, TaskSheet, ListSheet, SearchResults
  screens/      HomeScreen, ListScreen
  styles/       tokens.css (colours, blur, light/dark), base.css, app.css
public/         manifest.webmanifest, icons/
scripts/        gen-icons.mjs
```

Navigation is kept in the URL hash (`#/list/<id>`, `#/smart/today`) so the browser back button works.

## Accessibility

- Every control is a real button/input with a label; swipe actions are also available in the task
  sheet (Flag switch, **Delete Task**) for keyboard and VoiceOver users.
- Sheets trap focus, close with Escape, and return focus when they close.
- 44px tap targets, visible focus rings, text on glass kept at ≥ 4.5:1 contrast.
- `prefers-reduced-motion` turns off the animations; browsers without `backdrop-filter` get more
  opaque cards instead of blurred glass.
