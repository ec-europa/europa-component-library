---
name: ecl-create-static-page
description: Composes a standalone, ready-to-deploy static HTML page (homepage or inner page) out of real ECL component markup, with self-hosted CSS/JS/fonts/icons, using the scripts/static-pages build, serve and verify pipeline. Use when the user asks to build, mock up or prototype a static page, landing page, homepage or demo site from ECL components, outside Storybook and Twig.
---

# Compose a static HTML page from ECL components

The output is a deployable `.html` page, not a Storybook demo: everything must work
outside this repo. The technical side (rendering, asset self-hosting, icons, JS init,
preview, checks) is already done by `scripts/static-pages/` — see its
[README](../../../scripts/static-pages/README.md). This skill covers the judgement:
which structure and components fit the page, and the data traps that build silently.

Page-type rules and component lists live in one reference file per type. Read only
the one you need, once Step 0 has picked it:

- [`reference/homepage.md`](./reference/homepage.md)
- [`reference/inner-page.md`](./reference/inner-page.md)

## Step 0 — collect inputs

Ask in rounds, not all at once: later questions depend on earlier answers. Skip what
the request already answers ("inner page about batteries" answers type and content).

1. **System and page type** (ask together).
   - System: EC or EU, never mixed. No default, present both neutrally.
   - Page type: Homepage or Inner page. For any other type there is no reference
     file; derive the structure from the components' own docs (Step 1).
2. **Content source.**
   - Placeholder (default): each component's own `demo/data*.js`.
   - Themed: invented, illustrative content on a topic. Ask for the topic if missing.
   - Real: material the user supplies (sitemap, content export, documents).
   - Figma export: a mockup to reproduce. Follow
     [`reference/figma-export.md`](./reference/figma-export.md) instead of Step 1;
     Step 2's traps still apply.
3. **Page name, last.** Propose a slug (`homepage-batteries`, `inner-batteries`,
   plain `homepage` for a placeholder pass). Say so now if `dist/{page}/` exists.

Then open the reference file for the chosen type. It may ask a follow-up question
(inner page: layout shape).

## Step 1 — structure

Rules for every page type:

- `site-header` first, `site-footer` last. Start from `lib/common.js`'s
  `standardSiteHeader()` / `standardSiteFooter()` (logos wired, login and custom
  action removed). Use `site-footer-{ec|eu}.html.twig` for the system.
- The nav is not in site-header's demo data. Take it from `menu/demo/data--{ec,eu}.js`
  or `mega-menu/demo/data.js` and set `site_header.menu` or `site_header.mega_menu`.
  Keep at most 6 top-level items. For mega-menu, run `stripMegaMenu(items)`: it removes
  `info`/`featured`/`promotional` at every level. Keep the demo's `toggle`/`close`
  as they are; hand-written icon objects there render outdated icons.
- For each component, read its `src/components/{name}/README.md` (parameters) and its
  `usage.md` (when to use it). `usage.md` lives on the website, sometimes in a category
  folder: `find src/website/src/pages/ec/components -path '*/{name}/docs/usage.md'`.
  The reference lists are a shortcut, not a replacement.
- Derive the structure fresh each time. Don't copy a `src/page-example/*` composition
  or your last page of the same type; two pages with the same skeleton and different
  text means the structure wasn't re-derived.

## Step 2 — data

Start from each component's `demo/data*.js`, loaded with the `req` helper passed to
`{page}.data.js` (it handles ESM demo files). Trim fields the page doesn't need.
Don't invent copy on a placeholder pass.

Traps that build without errors and only show in the output:

- **`page-header` `title` is a plain string.** `page_header.title.link.label = '…'`
  writes to `String.prototype.link` and leaves the `<h1>` unchanged. More generally,
  check a component's demo data before writing into a nested `title`.
- **`date` blocks need `variant`** (`ongoing`, `past`, `canceled`). Without it there
  is no visual state. With real content, derive it from the source's snapshot date.
- **Don't copy a parameter between look-alike components** without checking the
  README (Banner has `full_width`, Spotlight doesn't).
- **Headings come from the page, not from component titles.** Most components
  render their title as a `<div>` or `<span>`, so a section built from one has no
  heading. Check the title element in the template (`figma/catalogue.js` lists
  it): when it isn't a heading, add an `<h2>` before the component, or give the
  component a heading tag if it has an option for it. Skip the `<h2>` when the
  component's title is itself a heading. From a design that shows the title
  inside the component, don't repeat it in an `<h2>`: flag the missing heading
  instead.
- **List-illustration `zebra`** only works with `column: 1`. Set `zebra: false` for
  any other column count.
- **Every body `<p>` needs `ecl-u-type-paragraph`** (or `-paragraph-lead`). Don't rely
  on a wrapping `.ecl` class as `page-fact-sheet` does.
- **Spacing utilities differ per system.** EU stops at `4xl`, EC goes to `13xl`. A
  missing class does nothing. Grep
  `src/presets/{system}/dist/styles/optional/ecl-{system}-utilities.css` before using
  one.
- **Item counts should fill the columns** (4 items → 4 or 2 columns, not 3).
- Drop `icon_path` fields (v4 leftover) and `placeholder` on form inputs (being
  removed from ECL defaults).

### Themed content

Keep the placeholder pass's components and data shape; rewrite only the text.

- **Clone a demo item and overwrite its values** instead of writing an object from
  memory. Flattening a nested field (e.g. navigation-list's
  `title: { link: { label, path } }`) renders `[object Object]`.
- **Icons**: always `{ name, family: 'phosphor' }`. Without `family` the icon renders
  nothing. Check names against
  `https://webtools.europa.eu/rest/wshape?family=phosphor` (`data.phosphor.name`).
  If nothing fits, reuse an icon already on the page.
- **Images**: `picsumImage(seed, width, height)`, with the same size for every image
  in a row and one seed per image. `STOCK_IMAGES` is a fallback; its mixed aspect
  ratios look uneven side by side.
- **Invented figures are fine but should look illustrative** (`00.0 million`). Drop
  `sources` rather than citing a real institution for a made-up number.

### Real content

- Put the source files and the script that extracts them in `dist/{page}/source/`.
  Write the extracted JSON next to `{page}.data.js` and `require()` it. Don't retype
  `.xlsx`/`.docx` content by hand. Parse it (e.g. `openpyxl`/`python-docx` in a
  throwaway venv), and regenerate by re-running the script, not by editing the JSON.
- Don't hotlink the source site's images. Use demo images or `picsumImage()`.
- Leave out a component the content has no data for (no invented statistics).
- Link teasers to their real URLs when known.

## Step 3 — write and build

If `dist/{page}/` already has a `.html.twig` or `.data.js`, ask before overwriting:
`dist/` is gitignored, so there is no copy to recover. Don't touch other pages'
folders.

Create in `scripts/static-pages/dist/{page}/`:

- `{page}.html.twig`: the Step 1 composition.
- `{page}.data.js`:
  `module.exports = function buildData({ REPO, PAGE_DIR, ASSETS_DIR, SYSTEM, req, clone }) { … return data; }`.
  Require `../../lib/common.js` and only the `lib/{type}.js` of the page's type.

The `fixtures/` folder has two minimal working examples.

```bash
node scripts/static-pages/build.js {page} {ec|eu}
```

## Step 4 — verify

```bash
node scripts/static-pages/verify.js {page} {ec|eu}
```

Run it after every build. It fails on `[object Object]`, missing local assets and
broken HTTP responses. It also lists the headings (check the `<h1>`, even when
hidden) and warns about icons without a family. Read that output; a zero exit code
is not enough.

To preview, run `node scripts/static-pages/serve.js` and open
`http://localhost:8080/{page}/{page}.html`. Pages don't work from `file://`. Leave
visual checks to the user unless they ask for a browser check.
