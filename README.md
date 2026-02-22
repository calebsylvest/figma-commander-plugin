---
created: 2026-02-20
updated: 2026-02-22
type: project-spec
project: figma-commander-plugin
tags: #side-project, #active
status: active
---

# Figma Commander

A Figma plugin that lets you control spacing, sizing, alignment, and other layout properties via typed commands — without mousing to the control panel.

---

## Problem

Figma's control panels require constant mouse travel to adjust properties like gap, padding, font size, opacity, and border radius. When deep in a layout flow, breaking hand position to click a number field interrupts thinking. There's no keyboard-native way to say "gap 8" after setting up auto layout.

## Solution

A persistent plugin panel with a typed command interface:

- **Type** commands: `gap 8`, `opacity 50`, `radius 4`, `width 200`
- Commands execute instantly on the current Figma selection
- Command history lets you re-run recent commands with one click

---

## Known Constraint: The Focus Problem

Figma plugins run in a sandboxed iframe. When you click the canvas, the plugin loses keyboard focus — meaning typed commands require clicking back into the plugin text field first. This is an inherent Figma platform limitation with no in-plugin workaround.

---

## Why Voice Was Considered (and Ruled Out)

The original PRD proposed using the Web Speech API (`webkitSpeechRecognition`) to capture voice commands. The assumption was that microphone input operates at the browser audio layer and would remain active regardless of iframe focus — making voice a hands-free solution to the focus problem above.

**This assumption was incorrect.** Figma Desktop does not grant microphone permissions to plugins. The plugin iframe runs in a restricted sandbox that blocks access to `getUserMedia` and the Web Speech API. Voice input is not viable within a Figma plugin without an external companion tool (e.g., a browser extension or OS-level app).

The plugin proceeds as a typed-command tool. Voice may be revisited via a companion approach in a future version.

---

## Command Reference (v1)

### Auto Layout / Spacing
| Command | Example | Action |
|---|---|---|
| `gap [n]` | `gap 8` | Set auto layout gap |
| `padding [n]` | `padding 16` | Set all padding equally |
| `padding [t] [r] [b] [l]` | `padding 8 16 8 16` | Set individual padding |
| `padding-top [n]` | `padding-top 24` | Set top padding only |
| `padding-right [n]` | same | Set right padding only |
| `padding-bottom [n]` | same | Set bottom padding only |
| `padding-left [n]` | same | Set left padding only |
| `direction row` | `direction row` | Set auto layout horizontal |
| `direction column` | `direction column` | Set auto layout vertical |
| `auto-layout` | `auto-layout` | Apply auto layout to selection |

### Sizing
| Command | Example | Action |
|---|---|---|
| `width [n\|fill\|hug]` | `width 320` | Set width |
| `height [n\|fill\|hug]` | `height fill` | Set height |
| `w [n]` | `w 200` | Width shorthand |
| `h [n]` | `h 48` | Height shorthand |

### Typography
| Command | Example | Action |
|---|---|---|
| `size [n]` | `size 16` | Set font size |
| `font-size [n]` | `font-size 24` | Set font size (verbose) |
| `weight [bold\|regular\|medium\|semibold\|light]` | `weight bold` | Set font weight |
| `line-height [n]` | `line-height 1.5` | Set line height |
| `letter-spacing [n]` | `letter-spacing 0.5` | Set letter spacing |

### Appearance
| Command | Example | Action |
|---|---|---|
| `opacity [n]` | `opacity 50` | Set opacity (0-100) |
| `radius [n]` | `radius 8` | Set border radius |
| `corner-radius [n]` | `corner-radius 12` | Set border radius (verbose) |

---

## Roadmap

### v1 (MVP)
- Typed command input with Enter to execute
- All commands in the Command Reference above
- Command history (last 20 commands, clickable to re-run)
- Current selection info in panel header
- Error feedback for unrecognized commands

### v2
- Custom command aliases (e.g., `card` → `gap 16 padding 24`)
- Persist command history across sessions via `figma.clientStorage`
- Undo last command button
- Figma Community plugin listing

### Future (needs companion tool)
- Voice input via Chrome extension or OS-level app (Raycast, Alfred)

---

## Files

- [[PRD|PRD — Full Product Requirements]] — Hand this to Claude Code to build
- This README — Project context and status

---

## Related

- [[02_Areas/Product Ideas|Product Ideas]] — Original evaluation
- [[02_Areas/Tasks|Tasks]] — Track build tasks here

*Project created: 2026-02-20*
