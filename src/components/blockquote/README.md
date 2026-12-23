# ECL Blockquote component

npm package: `@ecl/blockquote`

```shell
npm install --save @ecl/blockquote
```

<!-- generated:parameters:start -->
<!-- Generated from blockquote.schema.json, do not edit by hand. -->

### Parameters

- "color_mode" (string) (default: ''): EC only. Colour mode of the blockquote (adds ecl-color-mode--{name})
- "citation" (string) (default: ''): Quote text
- "author" (string) (default: ''): Author of the quote
- "lang" (string) (default: 'en'): Language of the quote text (lang attribute, ISO 639-1)
- "picture" (@ecl/picture) (default: {}): Picture next to the quote; requires img
- "sources_label" (string) (default: ''): Label before the sources
- "sources" (array) (default: []): Passed to @ecl/source, after the author; one item is shown as text, several as a list
  - "link" (@ecl/link) (optional): Source rendered as a branded link; takes precedence over name
  - "name" (string) (optional): Source rendered as plain text, when there is no link
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

<!-- generated:parameters:end -->

### Example:

<!-- prettier-ignore -->
```twig
{% include '@ecl/blockquote/blockquote.html.twig' with { 
  citation: 'Twenty years from now you will be more disappointed by the things that you didn’t do than by the ones you did do.', 
  author: 'Mark Twain',
  lang: 'en',
  sources_label: 'Sources:',
  sources: [
    { link: { label: 'Eurostat', path: exampleLink } },
    { name: 'European Commission' },
  ],
  picture: {
    img: {
      src: 'https://inno-ecl.s3.amazonaws.com/media/examples/example-image.jpg',
      alt: 'Image alternative text',
    },
    sources: [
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
