# ECL Link component

npm package: `@ecl/link`

```shell
npm install --save @ecl/link
```

<!-- generated:parameters:start -->
<!-- Generated from link.schema.json, do not edit by hand. -->

### Parameters

- "link" (object) (default: {}): Link definition
  - "label" (string) (default: ''): Link text
  - "path" (string) (default: ''): Link URL (href)
  - "type" (string) (default: ''): Link style; empty is an inline link; can be '', 'standalone', 'primary', 'primary-highlight', 'primary-highlight-inverted', 'primary-neutral', 'secondary', 'secondary-neutral', 'secondary-inverted', 'tertiary', 'tertiary-neutral', 'tertiary-inverted'
  - "inverted" (boolean) (default: false): Colours for a dark background
  - "branded" (boolean) (default: false): Brand colour
  - "aria_label" (string) (optional): aria-label attribute
  - "external" (boolean) (default: false): Shows the external link icon instead of the icon parameter
  - "sr_external" (string) (default: ''): Accessible name of the external link icon; ignored when extra_accessibility has a title
  - "icon_position" (string) (default: 'after'): Position of the icons; can be 'before', 'after'
  - "hide_label" (boolean) (default: false): Hides the label visually, screen readers still read it; requires an icon
  - "no_icon_wrapping" (boolean) (default: false): Keeps an icon placed after the label on the same line as the last word
  - "indicator" (@ecl/indicator) (default: {}): Requires an icon. Rendered on each icon, or once after the content when its position is 'standalone'; not rendered when empty
- "icon" (icon of @ecl/icon OR array of icon of @ecl/icon) (optional): One icon object, or a list of icons; ignored with link.external. An icon's extra_classes are added to the link icon classes
- "extra_accessibility" (extra_accessibility of @ecl/icon) (default: {}): Passed to the icons, eg. a title gives them an accessible name
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes; an id also sets the id {id}-label on the label, when there is an icon
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

<!-- generated:parameters:end -->

### Example:

<!-- prettier-ignore -->
```twig
{% include '@ecl/link/link.html.twig' with {
  link: {
    type: 'standalone',
    label: 'Standalone link',
    path: 'http://google.com',
    icon_position: 'after',
    aria_label: 'An aria label'
  },
  icon: {
    name: 'arrow-square-out',
    family: 'phosphor',
    extra_classes: 'my-extra-class-1 my-extra-class-2'
  },
  extra_classes: 'my-extra-class-1 my-extra-class-2',
  extra_attributes: [
    { name: 'data-test', value: 'data-test-value' },
    { name: 'data-test-1', value: 'data-test-value-1' }
  ]
} %}
```
