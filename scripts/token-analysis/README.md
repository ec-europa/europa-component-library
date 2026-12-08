# ECL Token Analysis Scripts

Scripts to analyse EC color design tokens across the ECL codebase.

## `analyse-ec-token.js`: `--cm-` token usage report

Reports which EC color-mode tokens (`--cm-*`, defined in
`src/themes/ec/_custom-properties.scss`) each package uses and which are
unused, plus developer notes (undefined tokens, theme keys never read).

```bash
# Run from repository root (after pnpm install)
node scripts/token-analysis/analyse-ec-token.js

# Options
node scripts/token-analysis/analyse-ec-token.js /path/to/ecl/repo
node scripts/token-analysis/analyse-ec-token.js --out /tmp/report.md
node scripts/token-analysis/analyse-ec-token.js --force   # see "Verification"
```

**Output:** `scripts/token-analysis/reports/token-usage-YYYY-MM-DD.md`

### How it works

Two independent analyses, in `token-usage.js`:

1. **Compiled CSS** (what the report shows): compiles the EC preset
   (`ec.scss`, `ec-print.scss`) with Sass and source maps, finds every
   `var(--cm-…)` in the output and attributes it, through the source map, to
   the package whose SCSS emitted it.
2. **Source scan** (the cross-check): reads `var(--cm-…)` in the SCSS sources,
   plus theme variables (`src/themes/ec/variables/`) that the preset passes to
   a package and that the package reads with `map.get()`.

Utility classes (`ec-utilities.scss`) build token names dynamically, so they
are compiled separately and only used to flag tokens that sites can still use
through `ecl-u-*` classes.

### Verification

The report is only written when both analyses find the same package/token
pairs, every token has a category (border, surface, on-surface) and every
compiled usage has a source location. Otherwise the script prints the
problems and exits with code 1, without writing a report.

A pair found only in the sources is accepted when all its evidence is inside
an `@if` block or reached through a dynamic map key (e.g. EU-only
`map.has-key` branches): the report lists those in its developer notes.

Tokens used but never defined are bugs in the components, not in the
analysis: they are printed as warnings and listed in the report.

`--force` writes the report anyway, with the problems listed at the top. Do
not share such a report with designers: fix the code or the script first.

### Tests

```bash
pnpm test:token-analysis
```

The fixture repo in `__fixtures__/repo` holds one trap per known way the
analysis can go wrong (token names that are prefixes of other tokens,
comments, unread theme keys, `@if` branches, dynamic keys, mixins, global
aliases, utility classes). Each trap is described in its
`_custom-properties.scss`.

When changing the script:

- Run the tests and the script on the real repo; both must pass.
- When a new kind of false result is found, add a trap to the fixture and a
  hand-written expectation to `token-usage.test.js` before fixing it. Do not
  replace expectations with snapshots.

## `list-ecl-token.js`: color token export

Compiles the EC and EU theme packages with Sass (the same way the real
presets do) and exports every resolved color design token to a single JSON
file, handy for diffing against an external source of truth (e.g. a Figma
color-styles export).

- Compiles `@ecl/theme-ec` and `@ecl/theme-eu` for real, so `map.get()`,
  `color-mix()` and CSS `var()` chains all resolve to final literal values
- Exports EC's flat palette tokens plus every `--cm-` color-mode token,
  including the base/default mode and all named modes
- Exports EU's flat palette tokens (EU has no color-mode system)
- Drops short internal `--c-*` aliases (e.g. `--c-p-600`) since they are
  plain duplicates of the long `--ecl-color-*` names

```bash
node scripts/token-analysis/list-ecl-token.js
node scripts/token-analysis/list-ecl-token.js /path/to/ecl/repo
node scripts/token-analysis/list-ecl-token.js --out /tmp/ecl-color-tokens.json
```

**Output:** `scripts/token-analysis/reports/ecl-color-tokens-YYYY-MM-DD.json`
with `ec.tokens`, `ec.colorModes` (per mode) and `eu.tokens`.

## Requirements

Both scripts need `pnpm install` first: they use the workspace's `sass`
dependency and the `@ecl/*` package links of the presets.

## Reports

Generated reports are saved in `reports/`. Reports dated before 2026-12-08
were produced by a former Python script that matched token names as
substrings: they over-report usage (e.g. `--cm-on-surface-1` counted inside
`--cm-on-surface-1-page-summary`) and should not be relied on.
