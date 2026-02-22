---
created: 2026-02-22
updated: 2026-02-22
type: testing
project: figma-commander-plugin
---

# Manual QA — Figma Commander

## Setup

1. Open Figma Desktop
2. Menu → Plugins → Development → New Plugin → Link existing plugin → select `manifest.json`
3. Run: Plugins → Development → Figma Commander
4. Keep the plugin panel open throughout all tests

---

## Test Fixtures

Create these layers in a test frame before starting:

- **Frame A** — a frame with auto layout (horizontal), contains 2–3 child rectangles
- **Frame B** — a frame without auto layout
- **Rect** — a plain rectangle
- **Text** — a text layer with a single font style
- **Mixed Text** — a text layer with two different font styles applied across characters

---

## 1. Auto Layout Commands

### gap
| Input | Selection | Expected |
|---|---|---|
| `gap 8` | Frame A | Item spacing → 8 |
| `gap 24` | Frame A | Item spacing → 24 |
| `gap 8` | Frame B | Error: needs auto layout first |
| `gap 8` | Rect | Error: RECTANGLE doesn't support gap |
| `gap` | Frame A | Error: Missing value |

### padding
| Input | Selection | Expected |
|---|---|---|
| `padding 16` | Frame A | All sides → 16 |
| `padding 8 16` | Frame A | Top/bottom → 8, left/right → 16 |
| `padding 4 8 12 16` | Frame A | Top 4, right 8, bottom 12, left 16 |
| `padding-top 24` | Frame A | Top padding → 24 only |
| `padding-right 12` | Frame A | Right padding → 12 only |
| `padding-bottom 12` | Frame A | Bottom padding → 12 only |
| `padding-left 12` | Frame A | Left padding → 12 only |
| `padding 16` | Frame B | Error: needs auto layout first |

### direction
| Input | Selection | Expected |
|---|---|---|
| `direction row` | Frame A | Layout direction → horizontal |
| `direction column` | Frame A | Layout direction → vertical |
| `direction horizontal` | Frame A | Layout direction → horizontal |
| `direction vertical` | Frame A | Layout direction → vertical |

### auto-layout
| Input | Selection | Expected |
|---|---|---|
| `auto-layout` | Frame B | Auto layout applied (horizontal) |
| `auto-layout` | Frame A | No change, no error |
| `auto-layout` | Rect | Error: Cannot apply auto layout to RECTANGLE |

---

## 2. Sizing Commands

### width / height
| Input | Selection | Expected |
|---|---|---|
| `width 320` | Rect | Width → 320, height unchanged |
| `height 48` | Rect | Height → 48, width unchanged |
| `w 200` | Rect | Width → 200 (shorthand) |
| `h 100` | Rect | Height → 100 (shorthand) |
| `width fill` | Child of Frame A | Layout sizing → fill container |
| `width hug` | Frame A | Layout sizing → hug contents |
| `height fill` | Child of Frame A | Layout sizing → fill container |

---

## 3. Typography Commands

### size / font-size
| Input | Selection | Expected |
|---|---|---|
| `size 16` | Text | Font size → 16 |
| `font-size 24` | Text | Font size → 24 |
| `size 16` | Frame A (with nested text) | Font size on all nested text → 16 |
| `size 16` | Rect | Error: No text layers in selection |

### weight / font-weight
| Input | Selection | Expected |
|---|---|---|
| `weight bold` | Text | Font weight → Bold |
| `weight regular` | Text | Font weight → Regular |
| `weight medium` | Text | Font weight → Medium |
| `weight semibold` | Text | Font weight → SemiBold |
| `weight light` | Text | Font weight → Light |
| `weight bold` | Mixed Text | Applies where possible, skips mixed segments |
| `weight unknown` | Text | Error: Unknown weight |

### line-height / letter-spacing
| Input | Selection | Expected |
|---|---|---|
| `line-height 24` | Text | Line height → 24px |
| `line-height 1.5` | Text | Line height → 1.5% (value < 5 treated as %) |
| `letter-spacing 0.5` | Text | Letter spacing → 0.5px |
| `letter-spacing -0.2` | Text | Letter spacing → -0.2px |

---

## 4. Appearance Commands

### opacity
| Input | Selection | Expected |
|---|---|---|
| `opacity 50` | Any node | Opacity → 50% |
| `opacity 100` | Any node | Opacity → 100% |
| `opacity 0` | Any node | Opacity → 0% |
| `opacity 150` | Any node | Opacity clamped → 100% |

### radius
| Input | Selection | Expected |
|---|---|---|
| `radius 8` | Rect | Corner radius → 8 |
| `radius 0` | Rect | Corner radius → 0 |
| `radius 8` | Text | Error: TEXT doesn't support corner radius |

---

## 5. Text Style Command

> Prerequisite: create at least one local text style in the test file (e.g. `Type/Body`, `Type/Heading`)

| Input | Selection | Expected |
|---|---|---|
| `style body` | Text | Text style applied (matches `Type/Body`) |
| `style heading` | Text | Text style applied (matches `Type/Heading`) |
| `style Type/Body` | Text | Text style applied (exact path match) |
| `style nonexistent` | Text | Error: Text style "nonexistent" not found |
| `style body` | Rect | Error: No text layers in selection |

---

## 6. Figma Variables ($token syntax)

> Prerequisite: create at least one local variable collection with FLOAT variables (e.g. `Spacing/sm = 8`, `Spacing/md = 16`)

| Input | Selection | Expected |
|---|---|---|
| `gap $sm` | Frame A | Gap → resolves to value of `sm` variable |
| `padding $md` | Frame A | All padding → resolves to value of `md` variable |
| `radius $sm` | Rect | Corner radius → resolves to value of `sm` variable |
| `gap $nonexistent` | Frame A | Error: Variable $nonexistent not found |
| `opacity $sm` | Any node | Opacity → resolves to value of `sm` variable |

---

## 7. Command History

| Action | Expected |
|---|---|
| Run any command | Appears at top of Recent Commands |
| Run 21 commands | Only the 20 most recent shown |
| Click a history row | Re-runs that command on current selection |
| Click ✕ on a history row | Row removed from list |
| Click "clear" | All recent commands removed |

---

## 8. Favorites

| Action | Expected |
|---|---|
| Click ★ on a history row | Command pinned to Favorites section; star turns gold |
| Favorites section hidden | Not visible when no favorites exist |
| Favorites section visible | Appears above Recent Commands when ≥1 favorite |
| Click ★ again (active) | Removed from Favorites; star turns grey |
| Click a favorites row | Re-runs that command on current selection |

---

## 9. Selection Info

| State | Expected header text |
|---|---|
| Nothing selected | "No selection" |
| One layer selected | Layer name + type (e.g. "Button (frame)") |
| Multiple layers selected | "3 nodes selected" |

---

## 10. Error & Feedback States

| Scenario | Expected |
|---|---|
| Unrecognized command (e.g. `foo`) | Red border on input, error feedback |
| Valid command, no selection | Error: "Nothing selected" |
| Success | Green feedback, auto-dismisses after 3s |
| Error | Red feedback, auto-dismisses after 3s |

---

## 11. Multi-Selection

| Input | Selection | Expected |
|---|---|---|
| `opacity 50` | 3 rectangles | Applied to 3/3 nodes |
| `gap 8` | Frame A + Rect | Applied to 1/2 nodes (rect fails gracefully) |
| `radius 4` | Frame A + Rect | Applied to 2/2 nodes |
