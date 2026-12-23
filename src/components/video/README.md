# ECL Video component

npm package: `@ecl/video`

```shell
npm install --save @ecl/video
```

<!-- generated:parameters:start -->
<!-- Generated from video.schema.json, do not edit by hand. -->

### Parameters

- "sources" (array) (default: []): Video files; the browser plays the first supported one
  - "src" (string) (optional): Video URL
  - "type" (string) (optional): MIME type, eg. 'video/mp4'
- "tracks" (array) (default: []): Text tracks, eg. captions
  - "src" (string) (optional): Track file URL (WebVTT)
  - "kind" (string) (optional): Track kind, eg. 'captions', 'subtitles'
  - "src_lang" (string) (optional): Track language (srclang), eg. 'en'
  - "label" (string) (optional): Track name shown in the player, eg. 'English'
- "poster" (string) (default: ''): URL of the image shown before playback
- "title" (string) (default: ''): Accessible name of the video (aria-label)
- "sr_video_label" (string) (default: ''): Added to the accessible name after the title, eg. 'Video'; only with a title
- "sr_video_player" (string) (default: ''): Added to the accessible name after the title when there is no sr_video_label, eg. 'Video player'; only with a title
- "controls" (boolean) (default: true): Shows the browser controls
- "autoplay" (boolean) (default: false): Starts playing on load (browsers usually require muted)
- "muted" (boolean) (default: false): Starts without sound
- "loop" (boolean) (default: false): Restarts at the end
- "zoom" (boolean) (default: false): Zooms the video on hover
- "extra_classes" (string) (default: ''): Extra classes (space separated)
- "extra_attributes" (array) (default: []): Extra attributes
  - "name" (string): Attribute name, eg. 'data-test'
  - "value" (string) (optional): Attribute value, eg. 'data-test-1'

<!-- generated:parameters:end -->

### Example:

<!-- prettier-ignore -->
```twig
{% include '@ecl/video/video.html.twig' with { 
    poster:  
      'https://inno-ecl.s3.amazonaws.com/media/examples/example-image5.jpg',  
    sources: [ 
      { 
        src: 'https://inno-ecl.s3.amazonaws.com/media/videos/big_buck_bunny.mp4', 
        type: 'video/mp4', 
      }, 
      { 
        src: 'https://inno-ecl.s3.amazonaws.com/media/videos/big_buck_bunny.webm', 
        type: 'video/webm', 
      }, 
    ], 
    tracks: [ 
      { 
        src: '/captions/bunny-en.vtt', 
        kind: 'captions', 
        src_lang: 'en', 
        label: 'English', 
      }, 
      {
        src: '/captions/bunny-fr.vtt', 
        kind: 'captions', 
        src_lang: 'fr', 
        label: 'French', 
      }, 
    ], 
} %} 
```
