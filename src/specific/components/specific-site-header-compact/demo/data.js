import dataSiteHeader from '@ecl/site-header/demo/data--ec';

const publicUrl = process.env.PUBLIC_URL || '';
const exampleLink = `${publicUrl}/example`;

export default {
  logo: {
    alt: 'European Union',
    path: exampleLink,
    src_desktop: '/standard-version/positive/logo-eu--en.svg',
    src_mobile: '/condensed-version/positive/logo-eu--en.svg',
  },
  tagline: 'The change we are making together.',
  language_selector: dataSiteHeader.language_selector,
  search_link: {
    label: 'Search',
    path: exampleLink,
  },
};
