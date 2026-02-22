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
- [ ] Update README.md to remove voice references

### Typed Command System
- [ ] Test all commands end-to-end in Figma Desktop (gap, padding, opacity, radius, width, height, font-size, weight)
- [ ] Verify `layoutSizingHorizontal` / `layoutSizingVertical` behavior for fill/hug sizing
- [ ] Verify mixed-font edge case in `setFontWeight`

### UI Polish
- [ ] Remove mic button and voice UI (once direction is decided)
- [ ] Add keyboard shortcut hint to input field placeholder
- [ ] Improve empty state when no selection is active
- [ ] Add undo last command button (v2)

### Stretch / v2
- [ ] Custom command aliases (e.g. `card` → `gap 16 padding 24`)
- [ ] Persist command history across plugin sessions (via `figma.clientStorage`)
- [ ] Configurable push-to-talk hotkey (if voice approach is revived via extension)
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
