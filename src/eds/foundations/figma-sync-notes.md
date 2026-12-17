# Figma sync notes

Running log of differences found between available implementation and the Figma
token exports it was built from, across sync passes. Not part of the published
package — internal tracking only.

## 2026-09-16 — Primitives (`Primitives - EC/Value.tokens.json`)

Corrections applied:

- Color: `european-blue-25` (`#f7f9ff` → `#fafafb`), `silver-fog-25`
  (`#f6f6f8` → `#fafafb`), `silver-fog-50` (`#f2f2f4` → `#f6f6f8`),
  `graphite-400` (`#4e4e56` → `#6a6a71`), `sunrise-orange-950` (`#763105` →
  `#471b00`).
- Alpha: `alpha-silver-fog-950-40` and `alpha-graphite-950-40`, `0.4` → `0.5`.
- All 15 `cm-*-950` domain colors: Figma now provides a real authored value
  for every one (previously approximated with a `shade()` Sass function
  darkening the `900` step, since no `950` existed in the source at the
  time). Replaced with the literal values; the `shade()` function is gone.
- `border-radius.full`: `999px` → `9999px`

## 2026-09-16 — Semantic + Breakpoints (`EC/Light+Dark.tokens.json`, `Breakpoints/*.tokens.json`)

Corrections applied:

- Typography semantic model restructured to match Figma:
  - Weight is no longer baked into the size/line-height step name (Figma
    decouples it entirely — `font-size`/`line-height` per step, weight
    chosen independently). Dropped compound steps like `heading.s-medium`,
    `paragraph.m-semi-bold`, `label.l-medium`.
  - Categories renamed/split: `microcopy.2xs` → `supportive.m`,
    `microcopy.xs` → `microcopy.m`.
  - Two new categories added: `placeholder.m`/`placeholder.s` (same values
    as `paragraph.m`/`paragraph.s`).
  - Real bug fixed: `mobile.display.xl` had `line-height` (28px) smaller
    than its `font-size` (44px) — would have visually clipped. Figma's
    actual value is `44/44`.
- Letter-spacing replaced entirely; Figma's actual model is a small,
  font-size-independent named scale (`default`/`neg-s`/`neg-xs`/`s`/`xs`).
- Grid primitives added (`columns`/`gutter`/`margin` per breakpoint tier).

## 2026-09-17 — Domain colors (`Domains/*.tokens.json`)

Corrections applied:

- Renamed `cm-*` ("color mode") to `domain-*` throughout — primitive family
  names (`cm-purple-violet` → `domain-purple-violet`, etc.) and the semantic
  `surface-cm-*-subtler`/`on-surface-cm-*-subtler`/`border-cm-*-subtle`
  tokens. Figma calls this category "domain", not "color mode"; only a name
  change — all 15 families' hex values are unaffected.

Discovered, not yet integrated:

- The figma export reveals a richer, dedicated semantic model for domain colors
  that we don't have at all: each of the 15 domain families (plus a
  `Default` one using `european-blue`) is its own Figma variable mode,
  providing 7 tokens per mode — `surface.default`, `surface.strong`,
  `on-surface.default`, `on-surface.strong`, `on-surface.default-strong`,
  `foreground.default`, `border.default` — using primitive steps `100`/`700`
  (not the `50`/`800`/`300` "subtler" tokens we already have, which come
  from the original Light/Dark semantic export and are a different,
  separate concept). This looks like a mode-switchable "domain badge/tag"
  system, analogous to how `light-dark()` switches color today, but with 16
  possible modes instead of 2 — would need a different mechanism (css class or
  data attribute) since `light-dark()` only supports two values. Not built —
  flagging for a scoped decision, same as the earlier typography pass.

## 2026-10-07 — EU theme (`EU/Light+Dark.tokens.json`)

Added as `theme-eu/` (Sass maps only). Notes:

- Only colors, shadow colors and font family (Arial) differ from EC; every
  other token is identical.
- `Primitives - EU` (`Mode 1.tokens.json`): colors in
  `theme-eu/primitives/_color.scss`. Every non-color primitive (dimension,
  font size/weight/letter-spacing, border, opacity, shadow) is identical to
  `Primitives - EC`; only the font family differs (Arial).
- The EU export follows a newer EC model than our `semantic/_color.scss`
  (the EC export shipped with it, dated 2026-09-23, adds/removes tokens and
  changes 7 values — see `docs/EDS/mapping-ecl-eds.md`). `theme-eu` keeps
  our current key set; the 45 keys per mode missing from the EU export are
  derived (EU primitive matching the EC one, or same value as the base
  state) and marked `// derived`.
- Figma issues: status "text on" tokens use the status color itself
  (contrast), `midtones (non-existent)` placeholders for blue/orange, dark
  mode status surfaces all equal to the default color,
  `on-surface-inverted-placeholder` aliases EC primitives.

## 2026-10-12 — EC semantic re-sync (`EC/Light+Dark.tokens.json`, 2026-10-07 export)

Corrections applied:

- Semantic colors re-synced: 7 light and 43 dark values changed, 9 tokens
  added (`on-surface-inverted-placeholder`,
  `foreground-primary--hover`/`--pressed`,
  `foreground-highlight--hover`/`--pressed`,
  `border-highlight--hover`/`--pressed`,
  `border-neutral-strong`/`--hover`), 43 repo-only tokens removed (mostly
  `--hover`/`--pressed` states, `surface-neutral-subtle*`,
  `foreground-inverted`, `border-neutral-subtle*`, `border-focus`). Figma's
  `border/default` stays `border-brand`.
- `theme-eu` keys aligned with EC (same removals/additions; new tokens use
  the EU export values) and checked against the EU export: every value
  matches it. Fixed dark `on-surface-inverted-subtle` (`extended-dark-80` →
  `extended-dark-60`), previously derived. `on-surface-inverted-subtle` and
  `border-brand` are no longer derived (both are in the EU export now). Only
  `on-surface-inverted-placeholder` stays derived: the EU export aliases EC
  primitives for it.
- Spacing/sizing: removed `sp-5xs`, `is-3xl`, `is-4xl`; added `is-3xs`
  (8px).

Not modelled (not needed): `text-decoration`, `paragraph-spacing`, per-role
font family (all Inter).

## 2026-11-30 — Figma comments (no new export)

- EC light `surface-primary-subtler`: `european-blue-50` → `european-blue-100`
  (`on-surface-primary-subtler` stays `european-blue-800`). Dark and
  `theme-eu` unchanged, pending confirmation.
- New regular/semibold variants for Display XL/L and Heading 2XL/XL/M: no
  token change, weight is not part of the typography map. Sizes and line
  heights in the design match the existing desktop steps.

## 2026-12-17 — EC/EU export, neutral tokens

Designer note: "Neutral colour subtler and subtle added and updated." Every
`*-neutral-*` token applied, plus the two changes below; the renames
(`border/default`, `--focussed`, `inverted/default--subtle`) are not.

- Added `surface-neutral-subtle`: EC light `silver-fog-100`, dark
  `graphite-600`; EU light `extended-dark-20`, dark `extended-dark-80`.
- `surface-neutral-subtler`: EC light `silver-fog-100` → `silver-fog-50`,
  dark unchanged (`graphite-800`). EU is derived (see below).
- Added `border-neutral-subtle`: EC light `silver-fog-400`, dark
  `graphite-600`. EU is derived (see below).
- EC light `border-neutral` `silver-fog-500` → `silver-fog-600`,
  `border-neutral--hover` `silver-fog-600` → `silver-fog-700`,
  `border-neutral-strong--hover` `silver-fog-900` → `silver-fog-800`. EC dark
  and EU unchanged.
- Added `alpha-backdrop-inverted-strong`: EC light `alpha-silver-fog-0-70`,
  dark `alpha-graphite-950-70`; EU light `alpha-white-700`, dark derived
  (see below).
- EC dark `surface-primary-subtle` `european-blue-800` → `european-blue-900`.

## Flagged for the Figma / design team — not fixed on our side

- EU `surface-neutral-subtler` aliases EC primitives (light
  `silver-fog-50`, dark `graphite-800`). Derived as `extended-dark-5` and
  `extended-dark-100`, the nearest EU primitives. Dark `extended-dark-100`
  is also the EU dark page background (`surface-elevation`), so that
  surface does not stand out: the EU scale has no step between `-80` and
  `-100`.
- EU `border-neutral-subtle` aliases EC primitives (light `silver-fog-400`,
  dark `graphite-600`). Derived as `extended-dark-40` and `extended-dark-80`
  (dark matches `border-disabled`, as in EC; `extended-dark-100` would be
  invisible on the page background).
- EU dark `alpha-backdrop-inverted-strong` aliases EC `alpha/graphite/950/70`.
  Derived as `alpha-dark-700` (same 70% alpha, EU dark base colour).

- Dark `on-surface-success` is `green-950` while every other status
  `on-surface` default is white — applied as is, likely a Figma error.

- EU `on-surface-inverted-placeholder` (light and dark) has no EU value: the
  export aliases EC primitives.

- `typography/letter-spacing/neg-s` is inconsistent across the three
  Breakpoints files: `Desktop.tokens.json` has `-2%` (correct, matches the
  name "neg-s" and the separate Primitives export's own value), but both
  `Mobile.tokens.json` and `Tablet.tokens.json` have `2%` — missing the
  minus sign. We used `-2%` (from Desktop / Primitives) as the source of
  truth; worth a data fix on the Figma side.
- The Breakpoints export's grid `min-width`/`max-width` ranges aren't
  contiguous: Mobile `320–480`, Tablet `768–996`, Desktop `1140–1440` —
  leaving `481–767` and `997–1139` uncovered by any tier. We only used the
  `min-width` values (768/1140) as the actual CSS switch points and
  ignored `max-width`.
- EC light `surface-primary-subtler` and `border-primary-subtler` are now
  both `european-blue-100`, so that border is invisible on that surface.
