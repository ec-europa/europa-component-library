# ECL animated numbers component

npm package: `@ecl/animated-numbers`

```shell
npm install --save @ecl/animated-numbers
```

<!-- generated:parameters:start -->
<!-- Generated from animated-numbers.schema.json, do not edit by hand. -->

### Parameters

- "with_background" (boolean) (default: false): Brand coloured background; disables counter_color
- "full_width" (boolean) (default: false): Spans the full viewport width (breaks out of the container) with the background of with_background; the content stays aligned with the grid
- "border" (boolean) (default: false): Items get a line on their start side instead of the card style (border and shadow)
- "counter_color" (boolean) (default: true): Primary colour for the values and icons, and branded source links; ignored with with_background or full_width
- "no_header" (boolean) (default: false): Hides the category and icon of every item
- "sources_label" (string) (default: ''): Label before the global sources; also the default label of the item sources
- "sources" (array) (default: []): Global sources, shown after the items
  - "link" (@ecl/link) (optional): Source rendered as a link; takes precedence over name
  - "name" (string) (optional): Source rendered as plain text, when there is no link
- "items" (array) (default: []): Key figures
  - "category" (string) (optional): Label in the item header
  - "icon" (@ecl/icon) (optional): Icon in the item header; its size is always 'xl' and its colour is set by counter_color
  - "prefix" (string) (optional): Text before the value
  - "prefix_label" (string) (optional): Screen reader text before the prefix; only rendered with a prefix
  - "value" (string): Number to animate, with '.' as decimal separator; other characters (eg. thousands separators) are removed by the animation
  - "suffix" (string) (optional): Text after the value
  - "suffix_label" (string) (optional): Screen reader text before the suffix; only rendered with a suffix
  - "description" (string) (optional): Text below the value
  - "sources_label" (string) (optional): Label before the item sources; defaults to the global sources_label
  - "sources" (array) (default: []): Item sources, shown below the description
    - "link" (@ecl/link) (optional): Source rendered as a link; takes precedence over name
    - "name" (string) (optional): Source rendered as plain text, when there is no link
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

<!-- generated:parameters:end -->

### Example :

<!-- prettier-ignore -->
```twig
{% include '@ecl/animated-numbers/animated-numbers.html.twig' with {
  counter_color: false,
  sources_label: 'Sources:',
  sources: [
    {
      link: {
        label: 'Eurostat',
        path: exampleLink,
      },
    },
    {
      link: {
        label: 'DG CNECT',
        path: exampleLink,
      },
    },
    {
      link: {
        label: 'Eurostat',
        path: exampleLink,
      },
    },
  ],
  items: [
    {
      category: 'Revenue',
      icon: {
        name: 'users',
        family: 'phosphor',
      },
      prefix: '',
      value: '213',
      suffix: '€',
      description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
    },
    {
      category: 'Revenue',
      icon: {
        name: 'currency-eur',
        family: 'phosphor',
      },
      prefix: 'billion',
      value: '888.2',
      suffix: '€',
      description:
        'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    },
  ],
} %}
```
