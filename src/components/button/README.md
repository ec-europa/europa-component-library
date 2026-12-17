# ECL Button component

npm package: `@ecl/button`

```shell
npm install --save @ecl/button
```

<!-- generated:parameters:start -->
<!-- Generated from button.schema.json, do not edit by hand. -->

### Parameters

- **"label"** (string) (default: ''): Visible text of the button
- **"size"** (string) (default: 'l'): Button size; can be 'l', 'm', 's'
- **"variant"** (string) (default: 'primary'): can be 'primary', 'secondary', 'tertiary'
- **"style"** (string) (default: ''): Not all styles are available for all variants; can be '', 'highlight', 'neutral', 'inverted', 'highlight-inverted'
- **"type"** (string) (default: 'submit'): HTML type attribute; can be 'submit', 'reset', 'button'
- **"disabled"** (boolean) (default: false): HTML disabled attribute
- **"hide_label"** (boolean) (default: false): Hide the label visually (screen reader only); requires an icon
- **"icon_position"** (string) (default: 'after'): can be 'before', 'after'
- **"icon"** (ECL Icon OR array of ECL Icon) (optional): One or several icons; extra_classes is used internally for positioning
- **"indicator"** (ECL Indicator) (default: {}): Only displayed with an icon and no label; must contain at least an empty value
- **"extra_classes"** (string) (default: ''): Extra classes (space separated)
- **"extra_attributes"** (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

### Blocks

- **"label"**: Replaces the label markup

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
    size: 'xs,' 
  }, 
  extra_classes: 'my-extra-class-1 my-extra-class-2', 
  extra_attributes: [ 
    { name: 'data-test', value: 'data-test-value' }, 
    { name: 'data-test-1', value: 'data-test-value-1' } 
  ] 
} %}
```
