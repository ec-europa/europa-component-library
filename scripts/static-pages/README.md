# ECL static page builder

Tooling behind the [`ecl-create-static-page`](../../docs/agentic/ecl-create-static-page/SKILL.md)
agent skill. It renders a page composed of real ECL component markup into a
standalone `.html` file. The page ships with its own CSS, JS, fonts and icons, so it
works outside the repo's Twig and Storybook tooling.

The skill decides what goes on the page: page type, structure and components. These
scripts do the technical part.

## Quick start

```bash
pnpm install
pnpm --filter '@ecl/preset-ec' run dist        # or preset-eu

node scripts/static-pages/build.js  my-page ec  # render dist/my-page/my-page.html
node scripts/static-pages/verify.js my-page ec  # check the result
node scripts/static-pages/serve.js              # preview on http://localhost:8080/my-page/my-page.html
```

`build.js` expects `dist/{page}/{page}.html.twig` and `dist/{page}/{page}.data.js` to
exist. Writing them is the skill's job.

## Layout

```
scripts/static-pages/
├── build.js, verify.js, serve.js   # commands: build, check, preview a page
├── screenshot.js                   # command: full-page screenshot (+ Figma comparison)
├── smoke.js                        # command: pnpm test:static-pages
├── lib/                            # helpers required by {page}.data.js
├── figma/                          # commands and data for a page built from Figma
├── fixtures/                       # minimal example pages, used by smoke.js
└── dist/                           # generated pages (not tracked)
```

### Commands

| File            | Purpose                                                                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `build.js`      | Renders `{page}.html.twig` with `{page}.data.js` through the repo's Twing setup, copies the preset assets next to it and wraps the result in an HTML skeleton (Webtools icons, `ECL.autoInit()`, optional stylesheets in the right order). |
| `verify.js`     | Checks a built page. It fails on `[object Object]` in the output, missing local assets, or a wrong HTTP status or `Content-Type` when served. It also lists the page's headings and icons, and warns about unknown icon names.             |
| `serve.js`      | Dependency-free local server. Pages must be served over `http://`: from `file://`, module scripts and the icon script are blocked, so JS and icons don't work.                                                                             |
| `screenshot.js` | Full-page screenshot of a built page with the system's Chromium; with a Figma render, side-by-side slices to compare them (`source/compare-{n}.png`).                                                                                      |
| `smoke.js`      | Copies each `fixtures/{page}/` into `dist/` and builds and verifies it for EC and EU. Run as `pnpm test:static-pages`, part of `pnpm test` in CI.                                                                                          |

### `lib/`

| File          | Purpose                                                                                                                                                                     |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `common.js`   | Helpers shared by every page type: preset asset copy, loader for components' `demo/data*.js`, standard site header and footer, mega-menu trimming, stock and picsum images. |
| `homepage.js` | Page-header data for a homepage: title visually hidden, no breadcrumb.                                                                                                      |
| `inner.js`    | Page-header data for an inner page: title and breadcrumb shown.                                                                                                             |
| `figma.js`    | Reads a Figma page model by node id (text, icons, images, repeated parts, row spans).                                                                                       |

A new page type gets its own `lib/{type}.js` and its own
`docs/agentic/ecl-create-static-page/reference/{type}.md`.

### `figma/`

| File                    | Purpose                                                               |
| ----------------------- | --------------------------------------------------------------------- |
| `extract.js`            | Figma export → page model (`source/model.json`) and flags.            |
| `inspect.js`            | Prints the page model as an outline, with node ids and layer paths.   |
| `fetch-images.js`       | Downloads the images the page uses from an image-fill export.         |
| `catalogue.js`          | ECL components with their display options, to match blocks against.   |
| `color-modes.js`        | EC colour mode of each block, and its background utility.             |
| `report.js`             | `figma-report.md` → shareable HTML report (`--standalone`: one file). |
| `known-components.json` | Confirmed Figma component → ECL matches.                              |

## Smoke test

If the smoke test fails after a component change, the change probably broke a demo data file
that `lib/common.js` relies on (site-header, site-footer, page-header, menu, mega-menu). Fix
the helper or the fixture rather than the component.

## Output

Each page is self-contained in its own folder, so it can be zipped and deployed on
its own:

```
dist/{page}/
├── {page}.html.twig    # composition
├── {page}.data.js      # data
├── source/             # optional: real-content files and their extraction script
├── {page}.html         # generated
└── assets/{ec|eu}/{styles,scripts,fonts,images}/
```

`dist/` is gitignored. Only the scripts in this folder are tracked, so deleting a page
folder also deletes its composition and data. Check what is in there before you clean
up.

## Requirements

- `pnpm install` at the repo root. `build.js` uses the `twing` dependency of
  `src/tools/test-utils`.
- The preset for the target system has been built (`src/presets/{ec|eu}/dist/` exists).
- Node only. No other dependencies.

## Troubleshooting

- **`Missing {page}.html.twig or {page}.data.js`**: the page hasn't been composed yet.
  Follow the skill from Step 0.
- **No icons, or component JS not working**: the page was opened via `file://`. Use
  `serve.js` instead.
- **Something looks wrong but the build passed**: run `verify.js`. Most problems,
  such as missing assets or badly shaped data, only show up in the rendered output.
- **An EU build fails where the EC build works**: the EU preset has a different asset
  layout. It has no self-hosted fonts, and its logos sit one folder deeper. Check
  `src/presets/eu/dist/` before assuming it matches EC.
