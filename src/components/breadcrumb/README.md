# ECL Breadcrumb component

npm package: `@ecl/breadcrumb`

```shell
npm install --save @ecl/breadcrumb
```

<!-- generated:parameters:start -->
<!-- Generated from breadcrumb.schema.json, do not edit by hand. -->

### Parameters

- "links" (array) (default: []): Breadcrumb items, the last one is the current page (rendered as text, not a link)
  - "label" (string): Item text
  - "path" (string) (optional): Item URL, not used for the last item
- "navigation_text" (string) (default: ''): Accessible name of the navigation (aria-label), eg. 'You are here:'
- "ellipsis_label" (string) (default: ''): Accessible name of the ellipsis button, eg. 'Click to expand'
- "ellipsis_text" (string) (default: '…'): Visible text of the ellipsis button
- "min_items_left" (integer) (default: 1): Items always shown before the ellipsis
- "min_items_right" (integer) (default: 2): Items always shown after the ellipsis, current page included; the ellipsis is added when there are more items than min_items_left + min_items_right
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

<!-- generated:parameters:end -->

### Example :

<!-- prettier-ignore -->
```twig
{% include '@ecl/breadcrumb/breadcrumb.html.twig' with { 
  links: [ 
    { 
      label: 'Link 1', 
      path: '/example' 
    }, 
    { 
      label: 'Link 2', 
      path: '/example' 
    }, 
    { 
      label: 'Link 3', 
      path: '/example' 
    }, 
    { 
      label: 'Link 4', 
      path: '/example' 
    }, 
    { 
      label: 'Link 5', 
      path: '/example' 
    }, 
    { 
      label: 'Link 6', 
      path: '/example' 
    }, 
  ], 
  navigation_text: 'You are here:',  
  ellipsis_label: 'Click to expand' 
} %}  
```
