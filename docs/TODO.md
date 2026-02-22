---
created: 2026-02-22
updated: 2026-02-22
type: todo
project: figma-commander-plugin
---

# TODO — Figma Commander

## In Progress

## Backlog

### Plugin Direction
- [ ] Decide on voice replacement strategy (drop voice / companion extension / OS-level hotkey tool)
- [ ] Update PRD.md to reflect dropped voice requirement and new approach

### Typed Command System
- [ ] Test all commands end-to-end in Figma Desktop (gap, padding, opacity, radius, width, height, font-size, weight)
- [ ] Verify `layoutSizingHorizontal` / `layoutSizingVertical` behavior for fill/hug sizing
- [ ] Verify mixed-font edge case in `setFontWeight`
- [ ] Test `style [name]` command with real local text styles
- [ ] Test `$token` variable syntax with real Figma local variables

### UI Polish
- [ ] Add keyboard shortcut hint to input field placeholder
- [ ] Improve empty state when no selection is active

### Stretch / v2
- [ ] Custom command aliases (e.g. `card` → `gap 16 padding 24`)
- [ ] Persist favorites + history across plugin sessions (via `figma.clientStorage`)
- [ ] Add undo last command button
- [ ] Figma Community plugin listing

## Done

- [x] Write PRD
- [x] Scaffold plugin (manifest.json, code.js, ui.html)
- [x] Build command parser (all v1 commands)
- [x] Build main thread executor
- [x] Build command history UI
- [x] Build selection info display
- [x] Build feedback/error display
- [x] Initialize git and push to GitHub
- [x] Remove voice controls from UI
- [x] Confirm plugin loads and typed commands + history work in Figma Desktop
- [x] Update README.md to remove voice references and document the mic permission limitation
- [x] Add favorite/star toggle to Recent Commands rows
- [x] Render a persistent Favorites section above Recent Commands
- [x] Add clear button to wipe entire Recent Commands list
- [x] Add per-row delete on Recent Commands items
- [x] Support variable token syntax in commands (e.g. `gap $sm`, `radius $card`)
- [x] Resolve $token → numeric value at execution time via Figma Variables API
- [x] Add `style [name]` command to apply a local text style by name
