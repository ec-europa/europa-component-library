# ECL Button component

npm package: `@ecl/button`

```shell
npm install --save @ecl/button
```

<!-- generated:parameters:start -->
<!-- Generated from button.schema.json, do not edit by hand. -->

### Parameters

- "label" (string) (default: ''): Button text
- "size" (string) (default: 'l'): Button size; can be 'l', 'm', 's'
- "variant" (string) (default: 'primary'): can be 'primary', 'secondary', 'tertiary'
- "style" (string) (default: ''): 'highlight' and 'highlight-inverted' are only available for the primary variant; can be '', 'highlight', 'neutral', 'inverted', 'highlight-inverted'
- "type" (string) (default: 'submit'): HTML type attribute; can be 'submit', 'reset', 'button'
- "disabled" (boolean) (default: false): Adds the HTML disabled attribute
- "hide_label" (boolean) (default: false): Hides the label visually (kept for screen readers) and renders an icon-only button; requires an icon
- "icon_position" (string) (default: 'after'): Position of the icons relative to the label; can be 'before', 'after'
- "icon" (@ecl/icon OR array of @ecl/icon) (optional): One icon object, or a list of at least two icons (a one-item list renders no icon). An icon's title makes it an image with that accessible name; its extra_classes are added to the button icon classes
- "indicator" (@ecl/indicator) (default: {}): Requires an icon. Rendered on each icon, or once after the content when its position is 'standalone'; not rendered when empty
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

### Blocks

- "label": Replaces the label markup; with an icon, only rendered when label is not empty

<!-- generated:parameters:end -->

### Example for primary button:

<!-- prettier-ignore -->
```twig
{% include '@ecl/button/button.html.twig' with { 
  variant: 'primary', 
  label: 'Example button', 
  disabled: false, 
  icon: { 
    name: 'corner-right',
    family: 'phosphor', 
    size: 'xs', 
  }, 
  extra_classes: 'my-extra-class-1 my-extra-class-2', 
  extra_attributes: [ 
    { name: 'data-test', value: 'data-test-value' }, 
    { name: 'data-test-1', value: 'data-test-value-1' } 
  ] 
} %}
```
