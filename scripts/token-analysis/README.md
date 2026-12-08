# ECL Token Analysis Scripts

Scripts to analyse EC color design tokens across the ECL codebase.

## `analyse-ec-token.js`: `--cm-` token usage report

Reports which EC color-mode tokens (`--cm-*`, defined in
`src/themes/ec/_custom-properties.scss`) each package uses and which are
unused, plus tokens used but never defined.

```bash
# Run from repository root (after pnpm install)
node scripts/token-analysis/analyse-ec-token.js

# Options
node scripts/token-analysis/analyse-ec-token.js /path/to/ecl/repo
node scripts/token-analysis/analyse-ec-token.js --out /tmp/report.md
node scripts/token-analysis/analyse-ec-token.js --force   # see "Problems"
```

**Output:** `scripts/token-analysis/reports/token-usage-YYYY-MM-DD.md`

### How it works

`token-usage.js` compiles the EC preset (`ec.scss`, `ec-print.scss`) with
Sass and source maps, finds every `var(--cm-…)` in the output and attributes
it, through the source map, to the package whose SCSS emitted it.

Sass does the hard part: theme maps, unread keys, `@if` branches and dynamic
keys are all resolved, so only what actually ships is counted. Token names
are read whole from the CSS, never searched for, so a token can't be matched
inside a longer one (e.g. `--cm-on-surface-1` inside
`--cm-on-surface-1-page-summary`).

Utility classes (`ec-utilities.scss`) are compiled separately and only used
to flag unused tokens that sites can still use through `ecl-u-*` classes.

### Problems

The report is not written, and the script exits with code 1, when a token has
no category (border, surface, on-surface) or a compiled usage has no source
location. `--force` writes it anyway, with the problems listed at the top: do
not share such a report with designers.

Tokens used but never defined are bugs in the components, not in the
analysis: they are printed as warnings and listed in the report.

### Tests

```bash
pnpm test:token-analysis
```

The fixture repo in `__fixtures__/repo` holds one trap per known way the
analysis can go wrong, each described in its `_custom-properties.scss`. The
tests only use the fixture, so component changes cannot break them.

When changing the script, run the tests and the script on the real repo. When
a new kind of false result is found, add a trap to the fixture and a
hand-written expectation to `token-usage.test.js` before fixing it.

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
