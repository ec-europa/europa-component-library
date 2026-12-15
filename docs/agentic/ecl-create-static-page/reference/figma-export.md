# From a Figma export

Content source for a page that reproduces a Figma mockup with ECL components. It
replaces Steps 1–2: the structure and content come from the design. The page-type
reference becomes a list of checks, reported as advisory flags, never applied over
the design.

## Input

Ask for these at the start. The user runs the requests with their own token: never
ask for the token, never run a request with it, and don't read files that might
hold it. The links inside the replies (images, render) are pre-signed and need no
token.

| Export    | Request (`:key` is the file key)                             | Needed for                    |
| --------- | ------------------------------------------------------------ | ----------------------------- |
| Structure | `GET /v1/files/:key/nodes?ids=<node-id>`                     | Everything (required)         |
| Images    | `GET /v1/files/:key/images`                                  | Real images instead of picsum |
| Variables | `GET /v1/files/:key/variables/local` (`file_variables:read`) | Colour mode names (EC)        |
| Render    | `GET /v1/images/:key?ids=<node-id>&format=png`               | Step 6, the visual comparison |

Also ask the system (EC or EU: the export doesn't say) and the page type (homepage
or inner page, for the hidden-title and breadcrumb rules). Keep the exports out of
the repo.

## Steps

1. **Extract.** Only displayed nodes are kept (a hidden layer or ancestor, or
   opacity 0, removes a node). The summary lists the mechanical flags, one per
   instance.
   ```bash
   node scripts/static-pages/figma/extract.js <structure.json> --out scripts/static-pages/dist/{page}/source/model.json
   node scripts/static-pages/figma/fetch-images.js <images.json> {page}   # if exported
   ```
   The model: `section` → `row` (12-column `span`s) / `group` (a frame around
   several blocks, with its `figmaName`) / `image` / `text` / `component`. A
   component has `properties`, `nested` (its inner instances' properties),
   `content` (displayed text, icons, images, with layer paths), and `spansFrame` +
   `background` when it is as wide as the frame on its own background.
   If fetch-images reports missing images, the image export is older than the
   frame: ask for a new one.
2. **Identify.** A component with `ecl` set comes from `figma/known-components.json`.
   For the others, read the whole catalogue first: what each component is and its
   display options (variants, layouts).
   ```bash
   node scripts/static-pages/figma/catalogue.js {ec|eu}
   ```
   Match on what the block shows, not on its Figma name: a row of vertical video
   thumbnails with arrows is gallery's `portrait` variant, not a carousel. Before
   deciding that nothing fits, read the README, demo data and story of every
   variant of the closest candidates, and give in the report the reason each was
   rejected. Only then flag it and leave it out.
   - A capture of a web page (html-to-figma) has generic components
     (`Component 7`), but its layer names are the page's HTML (`article.ecl-card`):
     identify from those, then check the content. Its icons are unnamed vectors:
     take them from demo data and flag them. It often has no auto layout, so
     side-by-side blocks are not a `row`: infer the columns from the widths and
     say so.
3. **Resolve.** For each component, read its README and demo data, then set its
   parameters from `properties` and `nested`, and its fields from `content`.
   - Rely on text order, font size and text style (`Heading/H5`) more than layer
     paths: designers rename layers freely. Text that fits no field is a flag.
   - The inner blocks in `nested` often hold the display settings (a banner's
     theme, text size, alignment). Compare nested button or link variants
     (`Hierarchy`, `Appearance`) with what the ECL `.html.twig` renders: a
     template may fix them (featured-item's link is always `primary-neutral`).
     No parameter for the Figma variant: flag it.
   - `spansFrame`: set the component's `full_width` option when it has one.
   - EC colour modes, per block:
     ```bash
     node scripts/static-pages/figma/color-modes.js <structure.json> [--variables <variables.json>]
     ```
     Pass `color_mode` to the components that take it; wrap the others' section
     in `ecl-color-mode--{name}`. When a named mode and the colours disagree,
     trust the colours.
4. **Write.** `{page}.data.js` reads the content from `source/model.json` by Figma
   node id with `lib-figma.js`: never retype Figma text.
   - `indexModel(model)` → `node(id)`; `texts(block)` and `images(block)` read a
     block and everything in it; `textsWhere(block, /path/)`, `icons(block)`;
     `imageSource(pageDir, image, seed)`; `phosphor(name)`;
     `rowItems(row, build, component)`, with `component` when the blocks aren't
     known components.
   - `{page}.html.twig`: one `.ecl-container` per section, one `.ecl-row` per Figma
     row with the model's spans.
5. **Build and verify** as in Steps 3–4.
6. **Compare** (with a render export). Download the render from the link in the
   reply to `dist/{page}/source/figma-render.png`, screenshot the page at the
   frame's width, and view both side by side (Figma left, half size) in slices:
   ```bash
   node scripts/static-pages/screenshot.js {page} 1280
   cd scripts/static-pages/dist/{page}/source
   convert \( figma-render.png -resize 50% \) \( -size 8x4000 xc:red \) \
     \( page-screenshot.png -resize 50% \) -background white +append sbs.png
   convert sbs.png -crop 1288x780 +repage sbs-%d.png
   ```
   Fix what is yours (a wrong image layer, a missed setting), rebuild and compare
   again. What the JSON can't say (a hand-drawn icon, a missed variant) shows here.
7. **Report.** `dist/{page}/figma-report.md`, in this order:
   - Decisions: Figma → ECL, parameters, confidence, rejected candidates.
   - Colour modes per block.
   - Flags, grouped by the categories below.
   - Visual comparison: each remaining difference and where it comes from (ECL,
     the design, open question).
   - Not from Figma: links, demo content, invented options.
   - Images, with no alt text (Figma has none).

## Rules

- **The design wins** over the page-type reference: a difference is an advisory
  flag. **ECL wins** over the Figma library's rendering: a difference that comes
  from the library itself is a library flag.
- **Fill what the design doesn't show from demo data** (submenus, language list,
  search form), and remove demo blocks the design doesn't display.
- **Components, not sub-components**: build every block from a full ECL component
  (a decorative image is a `media-container`, not `picture` plus utilities). If
  none fits, report it.
- **Utilities only for section spacing and backgrounds.** Map Figma gaps to the
  nearest `--ecl-spacing-*` token and check the class exists: utilities are
  grouped in the CSS (`.ecl-u-mt-3xl,.ecl-u-mv-3xl{…}`), so grep for the class
  name. Backgrounds: inside a colour mode, the `ecl-u-bg-surface-*` utilities;
  otherwise match the hex to `src/themes/{system}/maps/color.scss`.
- **Icons**: Phosphor names are PascalCase in Figma (`CalendarBlank` →
  `calendar-blank`). Social logos use the `networks` family, country flags the
  `flags` family (ISO codes: `cz`, `pt`). Tags take an icon, also in a card's tag
  list. Check names at `https://webtools.europa.eu/rest/wshape?family={family}`.
- **Images**: leave `alt` empty. **Links**: `/example`.

## Flag categories

| Category             | Meaning                                                                                               | For                                 |
| -------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Page vs ECL          | The design uses something ECL doesn't have (component, variant, untokenised text or colour, override) | The page's designer                 |
| To confirm           | A mapping decision made with medium or low confidence                                                 | The ECL and design teams            |
| Figma library vs ECL | The library renders a component differently from ECL                                                  | Whoever maintains the Figma library |
| Advisory             | Differs from the page-type reference or ECL usage guidance                                            | Optional                            |

When the user confirms an identification, add it to `figma/known-components.json`.
