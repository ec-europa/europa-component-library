# From a Figma export

Content source for a page that reproduces a Figma mockup with ECL components. It
replaces Step 1, including its header, menu and footer rules, and the content
choices of Step 2: the structure and content come from the design. Step 2's traps
still apply. The page-type reference becomes a list
of checks, reported as advisory flags, never applied over the design.

Facts about a component (its options, title element, fixed variants) come from its
README, demo data and template, read each time: don't rely on memory or examples.

## Input

Ask for these at the start. The user runs the requests with their own token: never
ask for the token, never run a request with it, and don't read files that might
hold it. The links inside the replies (images, render) are pre-signed and need no
token.

| Export    | Request (`:key` is the file key)                             | Needed for                     |
| --------- | ------------------------------------------------------------ | ------------------------------ |
| Structure | `GET /v1/files/:key/nodes?ids=<node-id>`                     | Everything (required)          |
| Images    | `GET /v1/files/:key/images`                                  | Real images instead of picsum  |
| Variables | `GET /v1/files/:key/variables/local` (`file_variables:read`) | Colour mode names (EC)         |
| Render    | `GET /v1/images/:key?ids=<node-id>&format=png`               | Seeing the design, comparisons |

Also ask the system (EC or EU: the export doesn't say) and the page type (homepage
or inner page, for the hidden-title and breadcrumb rules). Keep the exports out of
the repo.

## Steps

1. **Extract and look.** Only displayed nodes are kept (a hidden layer or
   ancestor, or opacity 0, removes a node). The summary lists the mechanical
   flags, one per instance.
   ```bash
   node scripts/static-pages/figma/extract.js <structure.json> --out scripts/static-pages/dist/{page}/source/model.json
   node scripts/static-pages/figma/fetch-images.js <images.json> {page}       # if exported
   node scripts/static-pages/screenshot.js {page} 1280 --render <render.json> # if exported
   ```
   Before the page is built, `screenshot.js` only downloads the render and slices
   it (`source/render-{n}.png`): view them all before mapping anything.
   Read the model with `inspect.js`, not by hand: one line per block or item,
   with the ids and full layer paths to use in `{page}.data.js`. Paths start at
   the component's first layer, often a wrapper: match their end
   (`/Quote Text$/`), not their start.
   ```bash
   node scripts/static-pages/figma/inspect.js scripts/static-pages/dist/{page}/source/model.json [node-id] [--nested]
   ```
   The model: `section` → `row` (12-column `span`s) / `group` (a frame around
   several blocks, with its `figmaName`) / `image` / `text` / `component`. A
   component has `properties`, `nested` (its inner instances' properties,
   identical ones counted once, private and spacer layers left out), `content`
   (displayed text, icons and images in paint order, with layer paths; an image
   covered by another is dropped), and `spansFrame` + `background` when it is as
   wide as the frame on its own background. Paint order isn't always reading
   order: images carry their `x`, `y` in the component, sort by them. Layer
   names are often leftovers: trust the text style. If fetch-images reports missing images, the image export is older
   than the frame: ask for a new one.
2. **Identify.** A component with `ecl` set comes from `figma/known-components.json`.
   For the others, read the whole catalogue first: what each component is, its
   display options (variants, layouts) and its title element.
   ```bash
   node scripts/static-pages/figma/catalogue.js {ec|eu}
   ```
   Match on what the block shows in the render, not on its Figma name: a variant
   of a component can look nothing like its default. Before deciding that nothing
   fits, read the README, demo data and story of every variant of the closest
   candidates, and give in the report the reason each was rejected. Only then flag
   it and leave it out.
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
   - The inner blocks in `nested` often hold the display settings (theme, text
     size, alignment). Compare nested button or link variants (`Hierarchy`,
     `Appearance`) with what the template renders: a template may fix them. No
     parameter for the Figma variant: flag it.
   - `spansFrame`: set the component's full-width option when it has one.
   - EC colour modes, per block:
     ```bash
     node scripts/static-pages/figma/color-modes.js <structure.json> [--variables <variables.json>]
     ```
     Each line gives the block's mode, the colours that show it, and the
     `ecl-u-bg-*` utilities that give its background in that mode. Pass
     `color_mode` to the components that take it; wrap the others' section in
     `ecl-color-mode--{name}` with the utility. A named mode is the block's mode;
     when some colours belong to another one, a part of the block uses it: check
     the render and flag what ECL can't follow. A mode whose block has no colour
     changing with it has nothing to apply: leave it out.
4. **Write.** `{page}.data.js` reads the content from `source/model.json` by Figma
   node id with `lib/figma.js`: never retype Figma text.
   - `indexModel(model)` → `node(id)`; `texts(block)` and `images(block)` read a
     block and everything in it; `textsWhere(block, /path/)`, `icons(block)`;
     `contentOf(block)` for all items in order; `splitAt(items, isStart)` cuts
     repeated parts (cards: each starts at its image);
     `imageSource(PAGE_DIR, image, seed)` (`PAGE_DIR` is passed to `buildData`);
     `phosphor(name)`; `rowItems(row, build, component)`, with `component` when
     the blocks aren't known components.
   - `{page}.html.twig`: one `.ecl-container` per section, one `.ecl-row` per Figma
     row with the model's spans.
5. **Build and verify** as in Steps 3–4. Check verify's heading list against the
   sections, as SKILL Step 2's heading rule says.
6. **Compare.** Screenshot the page at the frame's width and view every slice
   (Figma left, page right, half size):
   ```bash
   node scripts/static-pages/screenshot.js {page} 1280
   ```
   Fix what is yours (a missed setting, a wrong layer, a leftover demo field),
   rebuild and run it again. Before calling a difference ECL's, read the
   component's README options again: one may give the Figma look. What the JSON
   can't say (a hand-drawn icon, a missed variant) shows here.
7. **Report.** `dist/{page}/figma-report.md`, in this order:
   - Decisions: Figma → ECL, parameters, confidence, rejected candidates.
   - Colour modes per block.
   - Flags, grouped by the categories below.
   - Visual comparison: each remaining difference and where it comes from (ECL,
     the design, open question).
   - Not from Figma: links, demo content, invented options.
   - Images, with no alt text (Figma has none).

   Readers include designers and managers: plain words, one point per item.
   Then make the HTML version, with the summary, the side-by-side view and the
   flags grouped by who acts (`--standalone` embeds the images in one file to
   send):

   ```bash
   node scripts/static-pages/figma/report.js {page} [--standalone]
   ```

## Rules

- **The design wins** over the page-type reference: a difference is an advisory
  flag. **ECL wins** over the Figma library's rendering: a difference that comes
  from the library itself is a library flag.
- **Demo data fills what the design doesn't show** (submenus, language list, the
  text of a collapsed item). Demo items aren't uniform and carry fields the
  design may not show (extra labels, a poster over an image): after copying one,
  delete every field the design doesn't display. Remove demo blocks the design
  doesn't display, and keep what it shows even if a helper removes it.
- **Undesigned states** (other tab panels, which item is open, which slide shows):
  build only what the design shows, keep its content order, and flag the rest.
- **Components, not sub-components**: build every block from a full ECL component,
  never from a sub-component plus utilities. If none fits, report it.
- **Utilities only for section spacing, backgrounds and standalone headings.** Map
  Figma gaps to the nearest `--ecl-spacing-*` token and check the class exists:
  utilities are grouped in the CSS (`.ecl-u-mt-3xl,.ecl-u-mv-3xl{…}`), so grep for
  the class name. Outside a colour mode, match a background hex to
  `src/themes/{system}/maps/color.scss`. A heading outside any component takes the
  `ecl-u-type-heading-*` class closest to its Figma text style.
- **Icons**: Phosphor names are PascalCase in Figma (`CalendarBlank` →
  `calendar-blank`). Social logos use the `networks` family. An unnamed icon next
  to a country name is its flag: `flags` family, ISO code. Check names at
  `https://webtools.europa.eu/rest/wshape?family={family}`; no match is a flag.
- **Images**: leave `alt` empty. **Links**: `/example`.

## Flag categories

| Category             | Meaning                                                                                               | For                                 |
| -------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Page vs ECL          | The design uses something ECL doesn't have (component, variant, untokenised text or colour, override) | The page's designer                 |
| To confirm           | A mapping decision made with medium or low confidence                                                 | The ECL and design teams            |
| Figma library vs ECL | The library renders a component differently from ECL                                                  | Whoever maintains the Figma library |
| Advisory             | Differs from the page-type reference or ECL usage guidance                                            | Optional                            |

When the user confirms an identification, add it to `figma/known-components.json`.
