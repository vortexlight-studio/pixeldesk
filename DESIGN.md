---
name: PixelDesk · 像素工坊
description: 设计师随手图像预处理工作台与精选设计资源索引的设计系统规范。
colors:
  vermilion-seal: "#D84324"
  vermilion-deep: "#BF371B"
  vermilion-wash: "#FCECE8"
  jade-verified: "#176E50"
  jade-wash: "#E5F4EE"
  amber-notice: "#9E580D"
  stone-paper: "#F3F3EE"
  coated-white: "#FFFFFF"
  studio-subtle: "#EAEAE3"
  stage-mat: "#E3E3DC"
  sumi-shell: "#16181B"
  sumi-elevated: "#22252A"
  ink-primary: "#15171A"
  ink-secondary: "#494E57"
  ink-muted: "#5C626D"
  border-hairline: "#DCDCD3"
  border-frame: "#C2C3B8"
typography:
  headline:
    fontFamily: "\"Archivo\", \"PingFang SC\", \"Hiragino Sans GB\", \"Noto Sans SC\", sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.025em"
  title:
    fontFamily: "\"Archivo\", \"PingFang SC\", \"Hiragino Sans GB\", \"Noto Sans SC\", sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "-0.015em"
  body:
    fontFamily: "\"Archivo\", \"PingFang SC\", \"Hiragino Sans GB\", \"Noto Sans SC\", sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "\"Archivo\", \"PingFang SC\", \"Hiragino Sans GB\", \"Noto Sans SC\", sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.4
  mono:
    fontFamily: "\"Azeret Mono\", \"SF Mono\", ui-monospace, Menlo, Consolas, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "12px"
  md: "18px"
  lg: "24px"
  xl: "36px"
components:
  button-primary:
    backgroundColor: "{colors.vermilion-seal}"
    textColor: "{colors.coated-white}"
    rounded: "{rounded.sm}"
    padding: "0 15px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.vermilion-deep}"
  button-primary-disabled:
    backgroundColor: "{colors.studio-subtle}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.sm}"
    padding: "0 15px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.coated-white}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.sm}"
    padding: "0 15px"
    height: "36px"
  chip-preset-active:
    backgroundColor: "{colors.vermilion-wash}"
    textColor: "{colors.vermilion-seal}"
    rounded: "{rounded.sm}"
    padding: "7px 6px"
---

# Design System: PixelDesk · 像素工坊

## Overview

**Creative North Star: "The Studio Specimen & Optical Inspection Desk"**

PixelDesk serves working designers in active production flow. Rather than dressing a utility site in marketing gradients or soft pastel card decks, the visual language draws from East Asian graphic design technical inserts and prepress viewing desks: a deep sumi-graphite shell (`#16181B`) frames an unbleached stone-paper field (`#F3F3EE`) and crisp coated-white work surfaces (`#FFFFFF`).

Every visual decision prioritizes immediate scanability and accurate pixel inspection. Chrome recedes so uploaded photography, UI screenshots, and halftone scans sit against neutral daylight-balanced grounds without color cast interference. Dark mode (`data-theme="dark"`) shifts the studio into a calibrated charcoal darkroom (`#111316`) for late-night screen work.

**Key Characteristics:**
- High-contrast sumi-graphite command header paired with warm-neutral stone paper grounds.
- Zero-ornament 1px shared-border ledger grids in place of floating drop-shadow cards.
- Studio vermilion reserved strictly for primary actions, active tool indicators, and the optical split-curtain inspection handle.
- Tabular monospace numerals strictly scoped to pixel dimensions, file-size deltas, and keyboard shortcuts.

## Colors

The palette pairs neutral prepress paper tones with a single decisive studio vermilion seal and semantic jade/amber state inks.

### Primary
- **Vermilion Seal** (`#D84324`): Primary action buttons, active preset borders, split-curtain optical divider line and knob, and favorite stars.
- **Vermilion Deep** (`#BF371B`): Hover and active press state for primary buttons.
- **Vermilion Wash** (`#FCECE8`): Active preset chip fill and drag-over dropzone highlight.

### Secondary
- **Jade Verified** (`#176E50`): Local-privacy indicator, pixel dimension upgrade readouts, negative file-size delta percentages, and `国内直连` directory tags.
- **Amber Notice** (`#9E580D`): Positive byte-size increase warnings when converting compressed formats to uncompressed bitmaps.

### Neutral
- **Sumi Shell** (`#16181B`): Top navigation bar and workbench header rail.
- **Stone Paper** (`#F3F3EE`): Base page canvas ground, reducing glare around dense resource lists.
- **Stage Mat** (`#E3E3DC`): Neutral framing mat behind the live image comparison viewport.
- **Coated White** (`#FFFFFF`): Active workbench panel, inspector controls, and directory ledger cells.
- **Ink Primary** (`#15171A`): Headings, active labels, and primary site titles (`14.5:1` on white).
- **Ink Secondary** (`#494E57`): Descriptions and control labels (`8.1:1` on white).
- **Ink Muted** (`#5C626D`): Domains, secondary hints, and counts (`5.9:1` on white).

### Named Rules
**The Neutral Stage Rule.** Never tint the canvas stage behind an image being inspected; keep image framing surfaces achromatic so color and moiré judgments stay accurate.
**The Single Seal Rule.** Vermilion marks what is active or actionable—never background regions, decorative gradients, or inactive badges.

## Typography

**Body & UI Font:** `"Archivo"` (self-hosted WOFF2) paired with `"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif`
**Label/Mono Font:** `"Azeret Mono"` (self-hosted WOFF2) paired with `"SF Mono", ui-monospace, monospace`

**Character:** One clean CJK-first sans-serif family carries all headings, controls, and descriptions on a tight Operate-mode fixed `rem` scale (`1.125–1.2` step ratio), paired with tabular monospace exclusively for technical measurements.

### Hierarchy
- **Headline** (700, `1.375rem`, `1.35` line-height): Major section anchors such as `设计资源导航`.
- **Title** (700, `1.125rem`, `1.4` line-height): Workbench heading and directory category headers.
- **Body** (400–600, `0.875rem`, `1.5` line-height): Standard UI copy, inputs, and buttons.
- **Label** (600–700, `0.75rem`, `1.4` line-height): Inspector parameter labels, preset chips, and resource tags.
- **Mono** (600, `0.75rem`, `tabular-nums`): Pixel dimensions (`420 × 276 → 840 × 552`), byte savings, and `⌘K` keycaps.

### Named Rules
**The Measurement-Only Mono Rule.** Use monospace with `font-variant-numeric: tabular-nums` only for dimensions, byte counts, format extensions, Domains, and keyboard shortcuts—never as a decorative heading voice.

## Layout

- **Container:** Centered max-width `1340px` with `1.25rem` horizontal padding (`0.85rem` below `680px`).
- **First Viewport Workbench:** Two-column asymmetric studio grid (`minmax(0, 1fr)` canvas stage on the left, fixed `340px` parameter inspector on the right), collapsing cleanly to a single vertical stack below `960px`.
- **Directory Ledger:** Responsive multi-column shared-rule matrix (`repeat(auto-fill, minmax(290px, 1fr))`) using a `1px` structural gap over `--border-subtle` so adjacent entries share hairlines without doubled card margins.
- **Spacing Rhythm:** Headings maintain wider top clearance (`2rem–2.25rem`) than bottom binding (`0.75rem`) so every category header locks visually to the entries it governs.

## Elevation & Depth

Surfaces are flat and architectural at rest, separated by tonal contrast (`#16181B` shell → `#F3F3EE` page → `#E3E3DC` stage → `#FFFFFF` panels) and `1px` structural hairlines rather than drop shadows.

### Shadow Vocabulary
- **Floating Overlay** (`box-shadow: 0 16px 38px -10px rgba(18, 20, 24, 0.24)`): Applied exclusively to native `<dialog>` modals, the `2.5×` circular inspection loupe, toast alerts, and the floating back-to-top button.
- **Tactile Knob** (`box-shadow: 0 3px 10px rgba(15, 17, 20, 0.28)`): Applied to the circular split-curtain drag handle over live imagery.

### Named Rules
**The One-Elevation-Signal Rule.** Declare depth once per element—either a `1px` structural border or a floating shadow, never a soft shadow layered under a bordered card.

## Shapes

- **Outer Workbench Shell:** `14px` radius (`--radius-lg`) cleanly clipping the dark header and light body into one instrument unit.
- **Ledger Grids & Stage Viewport:** `10px` radius (`--radius-md`).
- **Controls, Buttons, Inputs & Selects:** Crisp `6px` radius (`--radius-sm`) for high-density desktop precision.
- **Quick Filter Toggles & Status Pills:** Full `999px` pill radius to distinguish filter toggles from action buttons.

## Components

### Buttons
- **Shape:** Compact studio rectangle (`6px` radius, `36px` standard height, `40px` full-width export CTA).
- **Primary:** Vermilion fill (`#D84324`) with white bold label; deepens to `#BF371B` on hover; transitions to an opaque neutral muted block (`#EAEAE3` fill, `#DCDCD3` border, `#5C626D` text at `5.2:1`) when disabled so vermilion marks only live actionable states.
- **Secondary:** Coated white fill with `1px solid #C2C3B8` border, shifting to `--bg-subtle` (`#EAEAE3`) on hover.

### Tool Tabs
- **Style:** Three equal-width folder-detent tabs docked along the bottom edge of the sumi-graphite workbench header (`10px 10px 0 0` top radius).
- **State:** Active tab adopts `--bg-surface` (`#FFFFFF` in light mode) to merge seamlessly into the workbench body below, lighting its SVG stroke icon in vermilion.

### Split-Curtain & 2.5× Loupe Stage
- **Behavior:** Overlays `beforeCanvas` via `clip-path: inset(...)` governed by an accessible `role="slider"` handle supporting pointer drag, touch, and Left/Right arrow keys, paired with an optional `176px` circular nearest-neighbor `2.5×` pixel magnifier.

### Directory Ledger Entries
- **Style:** Flat `#FFFFFF` cell inside a `1px` shared-border `.site-ledger` grid; displays a `36px` monogram/favicon badge, bold title, two-line clamped description, monospace domain footer, and compact semantic tags (`免费`, `国内直连`, `可商用`).

## Do's and Don'ts

### Do:
- **Do** use authored `1.8px`-stroke inline SVG icons at consistent `17px` / `14px` optical sizes across all controls.
- **Do** keep all three core image tools (`高清放大`, `清除摩尔纹`, `格式转换`) reachable in a single click inside the first viewport.
- **Do** use deterministic local two-character studio specimen marks inside `.site-favicon-box` with subtle category tinting so all 48 entries render identically in 0ms without external third-party favicon requests.

### Don't:
- **Don't** place uppercase eyebrow/kicker labels or decorative `01 / 02` numbers above section headings.
- **Don't** use emoji or Unicode symbols in place of drawn SVG icons.
- **Don't** add `box-shadow` to directory cells or inspector cards that already carry a `1px` border.
- **Don't** apply one-sided accent bars (`border-left: 3px solid`) on rounded containers.
