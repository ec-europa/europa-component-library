# ECL Add to calendar component

npm package: `@ecl/add-to-calendar`

```shell
npm install --save @ecl/add-to-calendar
```

<!-- generated:parameters:start -->
<!-- Generated from add-to-calendar.schema.json, do not edit by hand. -->

### Parameters

- "color_mode" (string) (default: ''): EC only. Colour mode of the component (adds ecl-color-mode--{name})
- "title" (string) (default: ''): Event title
- "meta" (array) (default: []): Event details, eg. date and location; rendered as a list when there is more than one item
  - "label" (string): Meta text
  - "icon" (icon of @ecl/icon) (optional): Icon before the label; its size is always 's'
- "button_add" (string) (default: []): Markup of the add to calendar button (managed by Webtools)
- "full_width" (boolean) (default: false): Spans the full viewport width (breaks out of the container); the content stays aligned with the grid
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

<!-- generated:parameters:end -->

### Example:

<!-- prettier-ignore -->
```twig
{% include '@ecl/add-to-calendar/add-to-calendar.html.twig' with { 
  title: 'Event title', 
  meta: [
    {
      icon: {
        name: 'calendar',
        family: 'phosphor',
      },
      label: '2018/10/22',
    },
    {
      icon: {
        name: 'map-pin',
        family: 'phosphor',
      },
      label: 'Luxembourg',
    },
  ],
} %} 
```
