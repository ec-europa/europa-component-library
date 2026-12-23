# ECL Source component

npm package: `@ecl/source`

```shell
npm install --save @ecl/source
```

Sub-component displaying a list of source references (links or plain text), used inside other components (Fact and figures, Animated numbers, ...).

Parent components should pass their own element classes (`label_extra_classes`, `list_extra_classes`, `item_extra_classes`, `source_extra_classes`) so the rendered markup keeps a semantic reference to them.

<!-- generated:parameters:start -->
<!-- Generated from source.schema.json, do not edit by hand. -->

### Parameters

- "tag" (string) (default: 'div'): Wrapper element, eg. 'footer'
- "label" (string) (default: ''): Text before the sources, eg. 'Sources:'
- "sources" (array) (default: []): Source references; one is shown as text, several as a list
  - "link" (link of @ecl/link) (optional): Source rendered as a link; takes precedence over name
  - "name" (string) (optional): Source rendered as plain text, when there is no link
- "inverted" (boolean) (default: false): Colours for a dark background (text and links)
- "branded" (boolean) (default: false): Brand colour for the links
- "label_extra_classes" (string) (default: ''): Extra classes on the label
- "list_extra_classes" (string) (default: ''): Extra classes on the list, when there are several sources
- "item_extra_classes" (string) (default: ''): Extra classes on each list item, when there are several sources
- "source_extra_classes" (string) (default: ''): Extra classes on each source link or text
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

<!-- generated:parameters:end -->

### Example:

<!-- prettier-ignore -->
```twig
{% include '@ecl/source/source.html.twig' with {
  label: 'Sources:',
  sources: [
    {
      link: {
        label: 'Eurostat',
        path: '/example',
      },
    },
    {
      name: 'European Commission',
    },
  ],
  label_extra_classes: 'ecl-fact-figures__sources-label',
  list_extra_classes: 'ecl-fact-figures__sources-list',
  item_extra_classes: 'ecl-fact-figures__sources-item',
  source_extra_classes: 'ecl-fact-figures__source',
} %}
```
