# ECL Icon component

npm package: `@ecl/icon`

```shell
npm install --save @ecl/icon
```

<!-- generated:parameters:start -->
<!-- Generated from icon.schema.json, do not edit by hand. -->

### Parameters

- "icon" (object) (default: {}): Icon definition
  - "name" (string) (default: ''): Icon name in its family, eg. 'arrow-down'
  - "family" (string) (default: ''): Icon family: 'phosphor', 'networks' (social networks) or 'flags'
  - "size" (string) (default: 'm'): Icon size; 'fluid' follows the font size; can be '2xs', 'xs', 's', 'm', 'l', 'xl', '2xl', 'fluid'
  - "transform" (string) (default: ''): Rotation or flip; can be '', 'rotate-0', 'rotate-90', 'rotate-180', 'rotate-270', 'flip-horizontal', 'flip-vertical'
  - "color" (string) (default: ''): Icon colour; empty uses the text colour; can be '', 'primary', 'inverted'
  - "title" (string) (default: ''): Accessible name; makes the icon an image (shortcut for extra_accessibility.title)
  - "style" (string) (default: ''): Webtools style of network icons, eg. 'monochrome', 'inverted'
- "as_image" (boolean) (default: false): Exposes the icon to assistive technologies (aria-hidden false); automatic with a title, which gives it its name
- "extra_accessibility" (object) (default: {}): Accessibility attributes
  - "title" (string) (optional): Accessible name (title attribute, with role 'img'); takes precedence over icon.title
  - "description" (string) (optional): Longer description (data-desc attribute)
  - "role" (string) (optional): Role attribute; 'img' when there is a title
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

<!-- generated:parameters:end -->

### Example:

<!-- prettier-ignore -->
```twig
{% include '@ecl/icon/icon.html.twig' with { 
  icon: { 
    name: 'arrow-down', 
    family: 'phosphor',
    size: 'm', 
    transform: 'rotate-90', 
    color: 'primary' 
  }, 
  extra_classes: 'my-extra-class-1 my-extra-class-2', 
  extra_attributes: [ 
    { name: 'data-test', value: 'data-test-value' }, 
    { name: 'data-test-1', value: 'data-test-value-1' } 
  ] 
} %} 
```
