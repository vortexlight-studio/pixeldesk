# Design System — PixelDesk · Search World

## North Star
"Bright Cobalt Light Studio & Zero-Upload Optical Desk" — Desktop-first (`1440×900` & `1920×1080`) light-only design workbench pinning three daily-use local image tools (`高清放大`, `清除摩尔纹`, `格式转换`) above a 145-site curated design directory and 24-term AI Glossary.

## Color Palette (Light-Only)
- **Primary Cobalt**: `#2563EB` (`--accent`, `--hot`), Deep Cobalt `#1D4ED8` (active chips/buttons for WCAG AA ≥ 5.1:1), Sky Accent `#0EA5E9` (brand gradient end)
- **Surfaces**: Ice-Blue Canvas `#EDF4FF` (`#F4F8FF → #E9F2FF → #E4EEFF`), Pure White Elevated Surface `#FFFFFF` (`--elev`), Soft Slate Tint `#F8FAFC`, `#F4F8FF`, `#EFF6FF`
- **Ink**: Primary `#0F172A` (`--ink`), Secondary `#475569` (`--ink2`), Muted Accessible `#526077` / `#64748B` (`--ink3`, WCAG AA ≥ 4.5:1 on white)
- **Borders**: Hairline Blue `rgba(37,99,235,.14)` (`--line`), Subtle `rgba(37,99,235,.07)` (`--line2`), Neutral `#E2E8F0`, `#CBD5E1`

## Typography
- **Brand Display**: `"Monument Extended"` (Ultrabold `800` for `Pixel`, Light `300` for `Desk`, self-hosted in `assets/fonts/`)
- **UI & Body**: `"Inter", "PingFang SC", "HarmonyOS Sans SC", system-ui, sans-serif`
- **Measurements & Code**: `"JetBrains Mono", "SF Mono", Consolas, monospace` (dimensions, byte sizes, dates, domains, keyboard shortcuts)

## Radii & Spacing
- **Radii**: `6px` (tags/chips), `7px–9px` (controls/buttons), `10px–12px` (cards/dropzone), `14px–16px` (search bar, studio shell, glossary cards), `999px` (pills), continuous superellipse squircle (`assets/logo.svg`)
- **Spacing**: `4px`, `8px`, `12px`, `16px`, `20px`, `28px`, `44px`

## Rules
- **Light-Only Studio**: Pure `#FFFFFF` workbench and search bar over soft ice-blue ambient glow; no dark mode.
- **Unified Studio Height**: Fixed responsive desktop height (`clamp(540px, calc(100vh - 350px), 720px)`) so switching between the 3 tools never shifts page layout.
- **Accessible Contrast Floor**: All body text, placeholders, domains, and labels maintain WCAG AA ≥ 4.5:1 contrast and ≥ 11px size.
- **Immutable Static Caching**: Serve `/models/*` (`esdnet.onnx`) and `/assets/fonts/*` with `Cache-Control: public, max-age=31536000, immutable` via Cloudflare Pages `_headers`.
