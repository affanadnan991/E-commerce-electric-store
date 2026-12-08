# VoltGear PK — Design System Master File

> **LOGIC:** When building or refining a specific page, check `design-system/pages/[page-name].md` first.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** VoltGear PK  
**Domain:** Dark Cinematic Gaming Gear & Consumer Electronics E-Commerce (Pakistan)  
**Generated via:** `ui-ux-pro-max` (`--design-system`) + Brand Magenta Specification  
**Date:** 2026-12-06  

---

## 1. Visual Style & Page Pattern

- **Style:** Dark Cinematic & Block-Based Depth (high-contrast obsidian surfaces, subtle 1px hairline borders, focused radial ambient lighting, pill CTAs)
- **Keywords:** Cinematic, tactical, high-contrast, neon-magenta accent, clean geometry, tactile depth, PKR-clear pricing
- **Storefront Pattern:**
  1. **Split Hero** — Value proposition + pill CTA (`Shop The Collection`) on the left, dramatic product spotlight with subtle radial magenta/violet ambient glow and faint watermark typography on the right
  2. **4-Column Trust Strip** — Circular magenta-ringed Lucide icons (Nationwide COD, 7-Day Returns, Pre-Dispatch QA, WhatsApp Support)
  3. **Bento Brand Story** — Dark setup showcase + violet-to-magenta gradient story card
  4. **Centered Categories Grid** — Uppercase tracked `CATEGORIES` header + uniform dark cards
  5. **Featured Product Spotlight & Catalog Grids** — Clean 4:3 product media, crisp PKR pricing, zero clutter

---

## 2. Color Palette (Brand Magenta on Near-Black)

| Role | Hex | CSS Variable | Usage |
|------|-----|--------------|-------|
| **Primary Brand / CTA** | `#d9209f` | `--color-primary` | Pill CTAs, active nav pills, focus rings, primary actions |
| **Primary Hover** | `#b81885` | `--color-primary-hover` | Hover state for primary magenta buttons |
| **Neon Highlight / Price Accent** | `#ff5fd2` | `--color-magenta-glow` | Highlighted headline keywords, spotlight prices, badge text, active links |
| **Secondary Ambient Accent** | `#7c3aed` | `--color-secondary` | Subtle hero radial glow & Brand Story violet-to-magenta gradient |
| **Page Background (Near-Black)** | `#0b0b0f` | `--color-bg` | Root canvas background |
| **Elevated Surface** | `#14141a` | `--color-surface` | Header, filter sidebar, modals, secondary panels |
| **Card Surface** | `#1b1b22` | `--color-card` | Product cards, category cards, checkout & admin panels |
| **Input / Recessed Surface** | `#101015` | `--color-input` | Form inputs, image frames, table headers |
| **Primary Text** | `#f8fafc` | `--color-text` | Headings, product titles, primary prices (≥ 14:1 contrast on `#1b1b22`) |
| **Muted Text** | `#9ca3af` | `--color-text-muted` | Subtitles, specs, metadata (≥ 5.8:1 contrast on `#1b1b22`) |
| **Hairline Border** | `rgba(255, 255, 255, 0.10)` | `--color-border` | Card edges, dividers, input outlines |
| **Success (COD / Verified)** | `#10b981` | `--color-success` | Delivered status, free-shipping unlocked, WhatsApp CTA |
| **Warning** | `#f59e0b` | `--color-warning` | Pending COD confirmation badges |
| **Danger / Error** | `#f43f5e` | `--color-danger` | Validation errors, remove/cancel actions |

---

## 3. Typography Pairing

- **Display / Heading Font:** `Russo One` (esports / hardware impact for hero headlines & uppercase section titles)
- **Body / UI Font:** `Chakra Petch` (technical, crisp readability for specs, PKR prices, filters, and forms; fallback: `"Inter", system-ui, sans-serif`)
- **Mood:** Gaming, precision hardware, esports, modern, trustworthy
- **Google Fonts:** `Chakra Petch` (`300;400;500;600;700`) + `Russo One` (`400`)

```css
@import url('https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;500;600;700&family=Russo+One&display=swap');
```

| Scale | Size / Line-Height | Weight | Usage |
|-------|--------------------|--------|-------|
| Hero H1 | `30px` (`360px`) → `48px` (`1024px+`) / `1.1` | `700–800` | Homepage & spotlight hero titles |
| Section H2 | `18px–24px` / `1.25` | `700` | `CATEGORIES` (tracked `0.18em`), Featured Gear |
| Card Title | `14px` / `1.35` | `600` | Product card titles (`line-clamp-2`) |
| Price (PKR) | `16px–24px` | `700` | Tabular numerals (`font-variant-numeric: tabular-nums`) |
| Body / UI | `14px–16px` / `1.5` | `400–500` | Descriptions, form labels, checkout fields |
| Micro / Meta | `11px–12px` / `1.4` | `600` | Brand labels, spec keys, badges |

---

## 4. Spacing, Radius & Shadow Tokens

| Token | Value | Usage |
|-------|-------|-------|
| `--space-section` | `48px–56px` | Vertical rhythm between major homepage sections |
| `--space-card` | `16px–24px` | Internal padding for cards and panels |
| `--radius-card` | `16px` (`rounded-2xl`) | Product cards, category tiles, checkout boxes |
| `--radius-hero` | `24px` (`rounded-3xl`) | Hero banner, spotlight banner, story card |
| `--radius-cta` | `9999px` (`rounded-full`) | Primary magenta CTAs, search bar, filter pills |
| `--shadow-card` | `0 10px 30px rgba(0, 0, 0, 0.35)` | Elevated dark surfaces |
| `--glow-magenta` | `0 8px 24px rgba(217, 32, 159, 0.28)` | Primary CTA hover & active spotlight focus |

---

## 5. Key Effects & Interactions

- **Ambient Hero Lighting:** Radial gradient (`rgba(217, 32, 159, 0.22)` → `rgba(124, 58, 237, 0.14)` → transparent) behind the hero showcase only — never behind body copy.
- **Tactile Card Hover:** Smooth `150–250ms` border shift to `rgba(255, 95, 210, 0.50)` (`#ff5fd2/50`) and subtle shadow lift without layout-shifting scale jumps.
- **Consistent Iconography:** Lucide SVG icons (`16px–20px`, `1.75px` stroke) inside circular magenta-tinted rings (`border-[#d9209f]/40 bg-[#d9209f]/10 text-[#ff5fd2]`).
- **Accessible Focus & Motion:** Visible `2px` `#ff5fd2` focus ring on keyboard navigation; respect `prefers-reduced-motion: reduce`.

---

## 6. Anti-Patterns (Do NOT Use)

- ❌ **Light-mode surface leaks:** Never use `bg-white`, `bg-slate-50`, or `text-slate-900` inside dark-theme cards, inputs, modals, or drawers.
- ❌ **Flat black without depth:** Avoid `#000000` everywhere; separate `#0b0b0f` canvas, `#14141a` shell, and `#1b1b22` cards with `rgba(255,255,255,0.10)` borders.
- ❌ **Overused neon bloom:** Keep magenta glow subtle and localized to primary CTAs and hero backdrop — never apply heavy drop-shadows to every card or text block.
- ❌ **Emojis as UI icons:** Always use Lucide SVG icons.
- ❌ **Layout-shifting hover transforms:** Never scale cards on hover in a way that shifts neighboring grid items.
- ❌ **Internal ops leakage on storefront:** Never display physical warehouse stock counts, supplier verification dates, or supplier costs on customer-facing cards, PDPs, or compare tables.
- ❌ **Fake social proof or urgency:** Never invent customer reviews, countdown timers, or artificial stock scarcity.
- ❌ **Horizontal overflow on mobile:** All grids and hero containers must include `min-w-0` and render cleanly at `360px` and `390px`.

---

## 7. Pre-Delivery Checklist

- [ ] Contrast ratio ≥ `4.5:1` for body/muted text and ≥ `3:1` for large headings/UI borders on `#0b0b0f` / `#1b1b22`
- [ ] `cursor-pointer` on all interactive buttons, cards, and links
- [ ] Smooth `150–300ms` transitions with `prefers-reduced-motion` support
- [ ] Zero horizontal scroll at `360px`, `390px`, `768px`, and `1440px`
- [ ] All touch targets (`Add to Cart`, mobile nav, filter controls) ≥ `44px` height
- [ ] Visible keyboard focus states (`#ff5fd2`) on all inputs, links, and buttons
