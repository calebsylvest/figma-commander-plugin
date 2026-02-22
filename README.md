---
created: 2026-02-20
updated: 2026-02-20
type: project-spec
project: figma-voice-plugin
tags: [#side-project, #active]
status: active
---

# Figma Commander (Voice + Command Plugin)

A Figma plugin that lets you control spacing, sizing, alignment, and other layout properties via voice commands or typed text — without mousing to the control panel.

---

## Problem

Figma's control panels require constant mouse travel to adjust properties like gap, padding, font size, opacity, and border radius. When deep in a layout flow, breaking hand position to click a number field interrupts thinking. There's no keyboard-native way to say "gap 8" after setting up auto layout.

## Solution

A persistent plugin panel with a command interface:

- **Type** commands: `gap 8`, `opacity 50`, `radius 4`, `width 200`
- **Speak** commands: say "gap eight" → executes instantly
- Voice stays active while you work in the canvas — no focus switching required

---

## Key Design Decision: Voice Sidesteps the Focus Problem

Figma plugins can't intercept global keyboard shortcuts (the plugin iframe loses keyboard focus when you click the canvas). But the Web Speech API captures audio at the browser level — it **keeps listening even when the canvas has focus**. Voice is therefore the best path to truly hands-free layout control.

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

## Voice Modes

| Mode | How it works |
|---|---|
| **Toggle** | Click mic button → start listening → click again to stop |
| **Push-to-talk** | Click and hold mic button → speak → release |

Voice mode preference is saved per user.

---

## Roadmap

### v1 (MVP)
- Typed command input with Enter to execute
- Voice toggle mode (mic on/off button)
- Push-to-talk (hold mic button)
- All commands in the Command Reference above
- Command history (last 10 commands, clickable to re-run)
- Current selection info in panel header
- Error feedback for unrecognized commands

### v2
- Word-number normalization ("eight" → 8, "fifty" → 50)
- Configurable hotkey for push-to-talk
- Custom command aliases (e.g., "card gap" → `gap 16 padding 24`)
- Undo last command button
- Figma Community plugin listing

---

## Files

- [[PRD|PRD — Full Product Requirements]] — Hand this to Claude Code to build
- This README — Project context and status

---

## Related

- [[02_Areas/Product Ideas|Product Ideas]] — Original evaluation
- [[02_Areas/Tasks|Tasks]] — Track build tasks here

*Project created: 2026-02-20*
