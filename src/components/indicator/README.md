# ECL Indicator component

npm package: `@ecl/indicator`

```shell
npm install --save @ecl/indicator
```

<!-- generated:parameters:start -->
<!-- Generated from indicator.schema.json, do not edit by hand. -->

### Parameters

- "value" (string) (default: ''): Visible value, eg. '22'; without value the indicator is a dot
- "sr_label" (string) (default: ''): Text for screen readers only, read after the value, eg. 'new items'
- "variant" (string) (default: ''): Background colour; empty is the default colour; can be '', 'success', 'warning', 'info'
- "shape" (string) (default: ''): Shape of the indicator; can be '', 'oval'
- "position" (string) (default: ''): Empty: top right corner of the parent; 'left': top left corner; 'standalone': inline, in the text flow; can be '', 'left', 'standalone'
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

<!-- generated:parameters:end -->

### Example

<!-- prettier-ignore -->
```twig
{% include '@ecl/indicator/indicator.html.twig' with {
  value: '22',
  sr_label: 'new items',
  extra_classes: 'my-extra-class-1 my-extra-class-2',
  extra_attributes: [
    { name: 'data-test', value: 'data-test-value' },
    { name: 'data-test-1', value: 'data-test-value-1' }
  ]
} %}
```
