# ECL Banner

npm package: `@ecl/banner`

```shell
npm install --save @ecl/banner
```

<!-- generated:parameters:start -->
<!-- Generated from banner.schema.json, do not edit by hand. -->

### Parameters

- "id" (string) (optional): Id of the banner, also used for the title and description ids; random when empty
- "color_mode" (string) (default: ''): EC only. Colour mode of the banner (adds ecl-color-mode--{name})
- "size" (string) (default: 'm'): Banner size; can be 'xs', 's', 'm', 'l'
- "font_size" (string) (default: 'm'): Size of the title and description; can be 's', 'm', 'l'
- "font_weight" (string) (default: 'light'): Font weight of the title and description; can be 'light', 'bold'
- "font_color" (string) (default: 'dark'): Colour of the title and description; only with media, box_background 'none' and no overlay; can be 'dark', 'light'
- "box_background" (string) (default: 'light'): Background of the content box, only with media; sets the text colour ('dark' is not supported with overlay); can be 'light', 'dark', 'none'
- "overlay" (boolean) (default: false): Semi-transparent layer over the media; the text is dark with box_background 'light', light otherwise
- "title" (string OR @ecl/link) (default: ''): Banner title, as text or as a link
- "description" (string OR @ecl/link) (default: ''): Text below the title, as text or as a link
- "link" (@ecl/link) (default: {}): Call to action below the description; its link type is set by box_background, and it is described by the title (or the description)
- "picture" (picture of @ecl/picture) (default: {}): Background picture; requires img, used before video
- "video" (@ecl/video) (default: {}): Background video, when there is no picture; always muted, looping and autoplaying, without controls
- "sr_play" (string) (default: ''): Accessible name of the video play button
- "sr_pause" (string) (default: ''): Accessible name of the video pause button
- "credit" (string) (default: ''): Media credit, shown at the bottom of the picture or video
- "horizontal" (string) (default: 'left'): Horizontal alignment of the content box; can be 'left', 'center', 'right'
- "vertical" (string) (default: 'center'): Vertical alignment of the content box; can be 'top', 'center', 'bottom'
- "full_width" (boolean) (default: false): Spans the full viewport width (breaks out of the container); the content stays aligned with the grid
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

<!-- generated:parameters:end -->

### Example:

<!-- prettier-ignore -->
```twig
{% include '@ecl/banner/banner.html.twig' with {  
  title: {
    link: {
      label: 'Lorem ipsum dolor sit amet consectetuer adipiscin',
      path: '#example',
    },
  },
  description:
    'Lorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa.',
  picture: {
    img: {
      src: 'url/path-to-image',
      alt: 'alternative text',
    },
  },
  credit: '© Copyright',
} %}
```
