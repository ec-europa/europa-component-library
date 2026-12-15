// Smoke-test fixture: inner page built from component demo data only.
const {
  standardSiteHeader,
  standardSiteFooter,
  stripMegaMenu,
} = require('../../lib/common.js');
const { innerPageHeader } = require('../../lib/inner.js');

module.exports = function buildData({ SYSTEM, req, clone }) {
  const siteHeader = standardSiteHeader(req, clone, SYSTEM, SYSTEM);
  const megaMenu = clone(req('mega-menu/demo/data.js'));
  megaMenu.items = stripMegaMenu(megaMenu.items);
  siteHeader.mega_menu = megaMenu;

  const pageHeader = innerPageHeader(req, clone);
  pageHeader.title = 'Smoke test inner page';

  return {
    system: SYSTEM,
    site_header: siteHeader,
    page_header: pageHeader,
    content_item: clone(req('content-item/demo/data--default.js')),
    site_footer: standardSiteFooter(req, clone, SYSTEM, SYSTEM),
  };
};
