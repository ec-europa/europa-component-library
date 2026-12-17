const publicUrl = process.env.PUBLIC_URL || '';
const exampleLink = `${publicUrl}/example`;

export default {
  id: 'banner-example-video',
  title: {
    link: {
      label: 'Lorem ipsum',
      path: exampleLink,
    },
  },
  description: {
    link: {
      label:
        'Lorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor.',
      path: exampleLink,
    },
  },
  link: {
    link: {
      label: 'CTA link',
      path: exampleLink,
      icon_position: 'after',
    },
    icon: {
      name: 'arrow-right',
      family: 'phosphor',
      size: 'xs',
    },
  },
  video: {
    poster:
      'https://vod.prd.commavservices.eu/12/224712/THUMB_I224712EN1W_V_1.jpg',
    sources: [
      {
        src: 'https://vod.prd.commavservices.eu/01/275521/019813ec-13ce-7136-ac0d-d7e24fec64c0/1080p-qaa.mp4',
        type: 'video/mp4',
      },
    ],
  },
  sr_play: 'Play video',
  sr_pause: 'Pause video',
  credit: '© Copyright',
};
