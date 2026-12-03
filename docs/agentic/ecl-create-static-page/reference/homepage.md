# Homepage

Step 1 rules for a homepage. Return to [`SKILL.md`](../SKILL.md) for Step 2.

## Structure

- **page-header**: always present but visually hidden, because it holds the page's
  only `<h1>`. Use `lib-homepage.js`'s `homepagePageHeader()` and set `title`.
- **Hero**: Banner, Carousel, or nothing (only the hidden page-header). Never
  Spotlight: it is a content callout, even though it looks like a hero (guidance from
  the ECL team). Set `full_width: true` on a Banner or Carousel hero.
- **Content**: `<main>` → `.ecl-container` → `.ecl-row` / `.ecl-col-*`.
- **Choices to vary between pages**: the hero (Banner, Carousel or none), and the
  highlight components (Card, Content-item, Featured-item, Story-card, Spotlight).

## Components

Check `usage.md` before relying on a row.

| Component                     | Fit          | Notes                                                                                                 |
| ----------------------------- | ------------ | ----------------------------------------------------------------------------------------------------- |
| Banner, Carousel              | Hero         | `full_width: true`                                                                                    |
| Highlighted-search            | Hero         | Only for a search-driven site                                                                         |
| Navigation-list               | Recommended  | The wayfinding component. `column` is 2 or 3. Keep the default variant unless images are sized for it |
| Card, Content-item            | Recommended  | Content-item: picture or `date`, not both (both render); same choice across the grid                  |
| Featured-item                 | Recommended  |                                                                                                       |
| Story-card                    | Recommended  | Give every item a description                                                                         |
| Spotlight                     | Content only | Not a hero                                                                                            |
| Fact-figures                  | Recommended  | With icons, 3 columns. Units (thousand, million, %) only where needed                                 |
| Slogan-ticker                 | Recommended  |                                                                                                       |
| Highlight-box                 | Recommended  |                                                                                                       |
| Social-media-follow           | Recommended  | At the bottom of the page                                                                             |
| Add-to-calendar               | Situational  | One featured event, never a grid. `full_width: true` only next to a full-width hero                   |
| List-illustration             | Avoid        | `usage.md` rules out navigation; Navigation-list covers it                                            |
| Category-filter               | Avoid        | For search and listing pages                                                                          |
| Breadcrumb, Inpage-navigation | N/A          | Inner pages only                                                                                      |
