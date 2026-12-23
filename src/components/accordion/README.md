# ECL Accordion component

npm package: `@ecl/accordion`

```shell
npm install --save @ecl/accordion
```

<!-- generated:parameters:start -->
<!-- Generated from accordion.schema.json, do not edit by hand. -->

### Parameters

- "color_mode" (string) (default: ''): EC only. Colour mode of the accordion (adds ecl-color-mode--{name})
- "items" (array) (default: []): Accordion items
  - "open" (boolean) (default: false): Opened on page load; in sidebar mode the breakpoint decides instead
  - "toggle" (object): Item header
    - "label" (string): Header text
    - "extra_classes" (string) (default: ''): Extra classes on the header (summary element)
  - "content" (string) (default: ''): Item content; HTML allowed
- "no_max_width" (boolean) (default: false): Removes the maximum width of the item content
- "sidebar" (boolean) (default: false): Sidebar layout: items are open from the breakpoint up and collapsed below it (handled by JS)
- "sidebar_media_query" (string) (default: ''): Only with sidebar. Media query above which items are open, eg. '(width >= 768px)'; empty uses the large breakpoint
- "icon" (icon of @ecl/icon OR array of icon of @ecl/icon) (default: [{ name: 'plus', family: 'phosphor' }, { name: 'minus', family: 'phosphor' }]): Toggle icons: the first is shown when the item is closed, the second when it is open; a single icon is always shown. Icon size defaults to 's'
- "name" (string) (default: ''): HTML name attribute set on every item, so only one item can be open at a time (also across accordions with the same name)
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

<!-- generated:parameters:end -->

### Example :

<!-- prettier-ignore -->
```twig
{% include '@ecl/accordion/accordion.html.twig' with {
  items: [
    {
      toggle: {
        label:
          'Delivery of last pending proposals, a common Destiny of unity, the hour of European Democracy',
      },
      content:
        'The College of Commissioners held today the first weekly meeting of 2019 which was devoted to discussing the challenges of this new year. Commissioners used the opportunity to take stock and discuss the year ahead, including the European elections in May and other important milestones ahead.',
    },
    ...
  ]
} %}
```
