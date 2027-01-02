# Design System — PixelDesk · 像素工坊

## North Star
**Crisp Blue & White Modern Tool Standard** — Logo-matched pure white (`#FFFFFF`) and light slate (`#F8FAFC`) studio anchored by cobalt blue (`#2563EB` / `#1D4ED8`), zero ambient glow orbs, zero frosted glass, zero `!important` overrides. Pins three zero-upload local image tools (`高清放大`, `清除摩尔纹`, `格式转换`) with a preloaded live split-compare specimen directly above a 146-site design directory and 24-term AI Glossary.

## Color Tokens
- **Surfaces**:
  - `--bg`: `#F8FAFC` (Crisp studio off-white ground & opaque sticky topbar)
  - `--surface`: `#FFFFFF` (Pure white sidebar, workbench, site cards, search input, drawer)
  - `--surface-2`: `#F1F5F9` (Canvas well & subtle secondary fill)
- **Borders**:
  - `--line`: `#E2E8F0` (1px hairline neutral dividers)
  - `--line-strong`: `#CBD5E1` (Control & button borders)
- **Ink (WCAG AA ≥ 7.2:1 on light surfaces)**:
  - `--ink`: `#0F172A` (Primary slate ink)
  - `--ink2`: `#334155` (Secondary descriptions & labels)
  - `--ink3`: `#475569` (Metadata, domains, placeholders)
- **Brand Blue (Logo-matched)**:
  - `--accent`: `#2563EB` (Primary CTA fill with `#FFFFFF` ink, split-slider handle, active borders)
  - `--accent-hover`: `#1D4ED8` (Hover CTA & active text — WCAG AA ≥ 6.7:1 on `#EFF6FF`)
  - `--accent-soft`: `#EFF6FF` (Unified selection tint for active nav, tabs, segmented buttons, filter chips)
  - `--accent-line`: `#93C5FD` (Active selection hairline border)
- **Signals**:
  - `--green`: `#16A34A` / `--green-ink`: `#15803D` (Local zero-upload readiness lamp & byte-saving readout)
  - `--red`: `#DC2626` (Cancel / error state)

## Typography
- **Display**: `"Barlow Condensed"` (self-hosted in `assets/fonts/`, weights `400` / `700`) for `PIXELDESK` lockup and English section subheads.
- **UI & Body**: `"PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei UI", "Inter", system-ui, sans-serif` (`14px` base, minimum `12px` floor everywhere).
- **Tabular Data**: `"JetBrains Mono", "SF Mono", ui-monospace, monospace` with `font-variant-numeric: tabular-nums` for dimensions, counters, dates, domains, and keyboard shortcuts.

## Interaction & Responsive Rules
- **Single Selection Grammar**: Active nav, tabs, segmented options, and filter chips all share `#EFF6FF` fill + `#1D4ED8` text + `#93C5FD` border. Only primary export/search CTAs use solid `#2563EB`.
- **Canvas Backdrop Switch**: Built-in `深底 / 浅底` checkerboard toggle inside `.pds-viewport`.
- **Responsive Breakpoints**: `1180px` (3-col), `980px` (stacked workbench), `860px` (top scrollable category bar, full-width search, visible 34×34px card actions), `560px` (1-col cards, zero horizontal overflow).
