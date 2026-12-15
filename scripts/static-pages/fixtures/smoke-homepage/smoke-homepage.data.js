// Smoke-test fixture: homepage built from component demo data only.
const {
  standardSiteHeader,
  standardSiteFooter,
} = require('../../lib/common.js');
const { homepagePageHeader } = require('../../lib/homepage.js');

module.exports = function buildData({ SYSTEM, req, clone }) {
  const siteHeader = standardSiteHeader(req, clone, SYSTEM, SYSTEM);
  siteHeader.menu = clone(req(`menu/demo/data--${SYSTEM}.js`));

  const pageHeader = homepagePageHeader(req, clone);
  pageHeader.title = 'Smoke test homepage';

  const banner = clone(req('banner/demo/data--image.js'));
  banner.full_width = true;

  return {
    system: SYSTEM,
    site_header: siteHeader,
    page_header: pageHeader,
    banner,
    card: clone(req('card/demo/data.js')),
    site_footer: standardSiteFooter(req, clone, SYSTEM, SYSTEM),
  };
};
