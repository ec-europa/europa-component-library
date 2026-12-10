# From a Figma export

Content source for a page that reproduces a Figma mockup with ECL components. The
structure comes from the design, not from Step 1's choices: the page-type reference
becomes a list of checks, reported as advisory flags, never applied over the design.

## Input

- A Figma REST export of one frame: `GET /v1/files/:key/nodes?ids=<node-id>`. The
  user runs the request with their own token. Never ask for the token, never run
  the request, and don't read files that might hold it.
- System (EC or EU): the export doesn't say. Ask.
- Page type: homepage or inner page, for the hidden-title and breadcrumb rules.

## Steps

1. **Extract.** Only displayed nodes are kept. Read the summary: it lists the
   mechanical flags.
   ```bash
   node scripts/static-pages/figma/extract.js <export.json> --out scripts/static-pages/dist/{page}/source/model.json
   ```
2. **Identify.** A component with `ecl` set comes from `figma/known-components.json`.
   For each `unknown-component` flag, identify the ECL component from its name,
   properties and content. If none fits, flag it and leave it out.
   - The model also has `group` blocks (a frame around several blocks, with its
     `figmaName`) and `image` blocks (a frame with an image fill).
   - A capture of a web page (html-to-figma) has generic components
     (`Component 7`) but its layer names are the page's HTML: `article.ecl-card`,
     `section#ecl-banner-…`. Identify from those names, then check the content.
     Icons in a capture are unnamed vectors: take them from demo data and flag them.
   - A capture often has no auto layout, so side-by-side blocks are not a `row`.
     Infer the columns from the widths and say so in the report.
3. **Resolve.** For each component, read its README and demo data, then decide its
   parameters from the Figma `properties` and its fields from the `content` list.
   Use the text order, font size and text style (`Heading/H5`, `Label/S`) more than
   layer paths: paths are designer-controlled and change without notice. Check
   `nested` too: the component's inner building blocks often hold the display
   settings (a banner's theme, text size, colour and alignment). Text that
   fits no field is a flag, not something to force in.
4. **Write.** `{page}.data.js` reads the content from `source/model.json` by Figma
   node id with `lib-figma.js` (`indexModel`, `texts`, `textsWhere`, `icons`,
   `images`, `phosphor`, `rowItems`). Never retype Figma text.
   `rowItems(row, build, component)` takes the ECL component name when the blocks
   aren't known components. `texts` and `images` read a group and everything in it.
   `{page}.html.twig`: one `.ecl-container` per section, one `.ecl-row` per Figma
   row with the model's spans.
5. **Report.** Write `dist/{page}/figma-report.md`: a decision table (Figma →
   ECL, decision, confidence), then the flags grouped as below.
6. Build and verify as in Steps 3–4.

## Rules

- **Displayed only.** Hidden layers don't exist for the page or the report.
- **The design wins** over the page-type reference. A difference from the reference
  is an advisory flag.
- **ECL wins** over the Figma library's rendering. A visual difference that comes
  from the library itself (not from this page) is a library flag.
- **Fill what the design doesn't show from demo data** (submenus, language list,
  search form), and remove demo blocks the design doesn't display.
- **Spacing**: map Figma gaps and paddings to the nearest spacing token
  (`--ecl-spacing-*` in the preset CSS) and check that the utility class exists.
  Utilities are grouped in the CSS (`.ecl-u-mt-3xl,.ecl-u-mv-3xl{…}`), so grep for
  the class name, not `name{`.
- **Colours**: match a background hex to the system palette
  (`src/themes/{system}/maps/color.scss`) and use the `ecl-u-bg-*` utility.
- **Icons**: Phosphor names are PascalCase in Figma (`CalendarBlank` →
  `calendar-blank`). Social logos use the `networks` family. Check names against
  `https://webtools.europa.eu/rest/wshape?family={phosphor|networks}`.
- **Images**: if the user exported the file's image fills
  (`GET /v1/files/:key/images`, with their token), run
  `node scripts/static-pages/figma/fetch-images.js <images.json> {page}`: it needs no
  token and saves the images in `dist/{page}/assets/figma/`. `imageSource()` uses
  them, or `picsumImage()` at the Figma size when there are none. Figma has no alt
  text: leave `alt` empty and list the images in the report.
- **Links**: `/example`.

## Flag categories

| Category             | Meaning                                                                                               | For                                 |
| -------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Page vs ECL          | The design uses something ECL doesn't have (component, variant, untokenised text or colour, override) | The page's designer                 |
| To confirm           | A mapping decision made with medium or low confidence                                                 | The ECL and design teams            |
| Figma library vs ECL | The library renders a component differently from ECL                                                  | Whoever maintains the Figma library |
| Advisory             | Differs from the page-type reference or ECL usage guidance                                            | Optional                            |

When the user confirms an identification, add it to `figma/known-components.json`.
