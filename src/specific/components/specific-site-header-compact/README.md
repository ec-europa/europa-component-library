# ECL specific Site header compact

Site-specific component, not part of ECL: it is only styled by the presets that include it (e.g. `@ecl/specific-preset-ep`).

The language switcher reuses the one of `@ecl/site-header` (markup, styles and `SiteHeader` script).

npm package: `@ecl/specific-site-header-compact`

```shell
npm install --save @ecl/specific-site-header-compact
```

### Parameters

- **"color_mode"** (string) (default: ''): Name of the color mode, applied on the header root
- **"logo"** (associative array) (default: {}): Logo image settings
  - "alt" (string) (default: ''): Logo alternative text
  - "title" (string) (default: ''): Logo title attribute
  - "path" (string) (default: ''): Logo link URL
  - "src_desktop" (string) (default: ''): Desktop logo image file path
  - "src_mobile" (string) (default: ''): Mobile logo image file path
  - "breakpoint" (string) (default: 'l'): Breakpoint from which the desktop logo is displayed
- **"tagline"** (string) (default: ''): Tagline displayed next to the logo
- **"language_selector"** (associative array) (default: {}): Language switcher settings, same structure as in `@ecl/site-header`
- **"search_link"** (associative array) (default: {}): Link to the search page
  - "label" (string) (default: ''): Link label, eg. 'Search'
  - "path" (string) (default: ''): Link URL
- **"extra_classes"** (optional) (string) (default: '') Extra classes (space separated)
- **"extra_attributes"** (optional) (array) (default: []) Extra attributes
  - "name" (string) Attribute name, eg. 'data-test'
  - "value" (string) Attribute value, eg: 'data-test-1'

### Example:

<!-- prettier-ignore -->
```twig
{% include '@ecl/specific-site-header-compact/site-header-compact.html.twig' with {
  logo: {
    alt: 'European Union',
    path: '/example',
    src_desktop: '/images/logo-eu/standard-version/positive/logo-eu--en.svg',
    src_mobile: '/images/logo-eu/condensed-version/positive/logo-eu--en.svg',
  },
  tagline: 'The change we are making together.',
  language_selector: {
    label: 'EN',
    aria_label: 'Change language, current language is English',
    overlay: {
      title: 'Select your language',
      close: { label: 'Close', hide_label: true },
      items: [
        { lang: 'en', label: 'English', path: '/example', active: true },
        { lang: 'fr', label: 'français', path: '/example' },
      ],
    },
  },
  search_link: {
    label: 'Search',
    path: '/search',
  },
} %}
```
