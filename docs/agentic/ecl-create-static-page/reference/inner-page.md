# Inner page

Step 1 rules for an inner page. Return to [`SKILL.md`](../SKILL.md) for Step 2.

## Layout shape (ask first)

Ask on its own, because the answer sets the grid:

- **Sidebar**: a long page in sections. `inpage-navigation` in `.ecl-col-l-3`, the
  content in `.ecl-col-l-9`, with an `<h2 id="…">` for each section. Similar to
  `src/page-example/page-inner`.
- **Single column**: shorter content at full container width, optionally opening
  with a content Banner below the page-header. Similar to
  `src/page-example/page-fact-sheet`.

Use the examples as a reference, but don't copy them as they are.

## Structure

- **page-header**: title visible and breadcrumb filled. Use `lib-inner.js`'s
  `innerPageHeader()`, then set `title` and `breadcrumb.links`.
- **No hero.** A single-column Banner is content below the page-header, without
  `full_width`.
- **Body text**: write or extract full paragraphs between components, not
  teaser-length text. Placeholder passes can reuse long demo text (Blockquote,
  Featured-item `description`).
- **Choices to vary between pages**: the highlight (Featured-item, Story-card,
  Blockquote, List-illustration), and Tabs versus plain sections.

## Components

Check `usage.md` before relying on a row.

| Component                                           | Fit                | Notes                                                                        |
| --------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------- |
| Breadcrumb                                          | Always             | Set through `page_header.breadcrumb`, not on its own                         |
| Inpage-navigation                                   | Sidebar shape only | Links to the `id` of each section's `<h2>`                                   |
| Banner                                              | Single column only | Content banner, not a hero                                                   |
| Featured-item                                       | Recommended        | Alternate the `left`/`right` variants when repeated                          |
| Story-card                                          | Recommended        | Give every item a description                                                |
| Fact-figures                                        | Recommended        | With icons, 3 columns                                                        |
| List-illustration                                   | Recommended        | Illustrates content, not navigation                                          |
| Blockquote                                          | Recommended        | Breaks up long text                                                          |
| Ordered/Unordered-list                              | Recommended        |                                                                              |
| Spotlight                                           | Content only       | Not a hero                                                                   |
| Card, Content-item                                  | Situational        | Related or further reading. Content-item: picture or `date`, not both        |
| Navigation-list                                     | Situational        | A list of links in the content, not the page navigation                      |
| Table, Timeline, File                               | Situational        |                                                                              |
| Gallery                                             | Situational        | Usually at the end of a section                                              |
| Tabs                                                | Situational        | Each panel needs its own `id="ecl-tabs-N"` markup; see the README            |
| Modal                                               | Situational        | Needs a trigger button with a matching `id` (as in `page-inner`)             |
| Animated-numbers                                    | Situational        | Full-width figures band above the footer (`with_background: true`)           |
| Highlight-box, Add-to-calendar, Social-media-follow | Situational        | Add-to-calendar: one event, never a grid. Social-media-follow: at the bottom |
| Carousel, Slogan-ticker                             | Avoid              | No rotating content on inner pages                                           |
| Highlighted-search                                  | Avoid              |                                                                              |
| Category-filter                                     | Avoid              | For search and listing pages                                                 |
