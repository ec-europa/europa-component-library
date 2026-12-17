# ECL v6 migration notes

The following guidelines aim to facilitate the migration from ECL v5 to v6.

## Code previously deprecated in v5

Following elements have been deprecated, and are removed in ECL v6

### Tokens

- token `border-high` (css: `--cm-border-high`)

### Components

- category filter:
  - class `ecl-category-filter__list-item--open` (replaced by the native `open` attribute on `ecl-category-filter__details`)
- featured item:
  - parameter `link_highlighted` (replaced by `link_display`)
- file:
  - parameter `variant` (not used anymore)
  - parameter `detail_meta` (replaced by `primary_meta`)
  - parameter `translation.toggle` (now set in the template directly)
- gallery:
  - parameter `grid` (replaced by `variant`)
  - parameter `disable_hover` (title display has been homogenized)
- highlighted search:
  - parameter `search_input` (replaced by `search_fields`)
  - parameter `search_helper` (replaced by `helper_text` in `search_fields`)
- page header:
  - parameter `has_background` (replaced by `background_color`)
- site header:
  - parameter `banner_top` (previously used for class name)
