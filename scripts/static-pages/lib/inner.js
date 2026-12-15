// Inner-page-only helper. Pulled in only by an inner page's data.js — see
// docs/agentic/ecl-create-static-page/SKILL.md's intro and lib/common.js's header comment for
// why this isn't just folded into lib/common.js.

// Inner-page page-header: title shown and a breadcrumb added (page-header's
// demo data has none). Pictures and expandable are stripped. The page's
// data.js still sets the real title and breadcrumb.links.
function innerPageHeader(req, clone) {
  const pageHeader = clone(req('page-header/demo/data.js'));
  delete pageHeader.picture_background;
  delete pageHeader.picture_thumbnail;
  delete pageHeader.expandable;
  pageHeader.breadcrumb = clone(req('breadcrumb/demo/data--simple.js'));
  return pageHeader;
}

module.exports = {
  innerPageHeader,
};
