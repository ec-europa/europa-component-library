# ECL Picture component

npm package: `@ecl/picture`

```shell
npm install --save @ecl/picture
```

<!-- generated:parameters:start -->
<!-- Generated from picture.schema.json, do not edit by hand. -->

### Parameters

- "picture" (object) (default: {}): Picture definition
  - "img" (object) (optional): Default image; the img element is only rendered when set
    - "src" (string) (optional): Image URL
    - "alt" (string) (optional): Alternative text; empty for a decorative image, no alt attribute when not set
  - "sources" (array) (optional): Alternative images; the browser uses the first matching one, so list them from the largest media condition
    - "src" (string) (optional): Image URL (srcset)
    - "media" (string) (optional): CSS media condition, or a breakpoint name ('xs', 's', 'm', 'l', 'xl', 'xxl') used as a min-width
    - "type" (string) (optional): MIME type, eg. 'image/webp'
  - "image_anchor" (string) (optional): Image position when cropped (CSS object-position), eg. 'top left'; two percentages (eg. '20% 80%') are a focal point kept visible by the script
  - "debug_position" (boolean) (optional): Shows a marker on the focal point; only with image_anchor
- "lazy" (boolean) (default: false): Lazy loading of the image (loading attribute)
- "zoom" (boolean) (default: false): Zooms the image on hover and focus
- "extra_image_classes" (string) (default: ''): Extra classes on the img element
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

<!-- generated:parameters:end -->

### Example:

<!-- prettier-ignore -->
```twig
{% include '@ecl/picture/picture.html.twig' with {
  picture: {
    img: {
      src: 'https://inno-ecl.s3.amazonaws.com/media/examples/example-image.jpg',
      alt: 'Image alternative text',
    },
    sources: [
      {
        src: 'https://inno-ecl.s3.amazonaws.com/media/examples/example-image6.jpg',
        media: '(min-width: 90rem)'
      },
      {
        src: 'https://inno-ecl.s3.amazonaws.com/media/examples/example-image5.jpg',
        media: 'xl',
      },
      {
        src: 'https://inno-ecl.s3.amazonaws.com/media/examples/example-image4.jpg',
        media: 'l',
      },
      {
        src: 'https://inno-ecl.s3.amazonaws.com/media/examples/example-image3.jpg',
        media: 'm',
      },
      {
        src: 'https://inno-ecl.s3.amazonaws.com/media/examples/example-image2.jpg',
        media: 's',
      },
    ],
  },
} %}
```
