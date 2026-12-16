// Renders dist/{page}/{page}.html.twig with {page}.data.js into a standalone page (see README.md).
// Run: node scripts/static-pages/build.js [page=homepage] [ec|eu=ec]

const path = require('path');
const fs = require('fs');
const { copyPresetAssets, clone, makeReq } = require('./lib/common');

const PAGE = process.argv[2] || 'homepage';
const SYSTEM = process.argv[3] || 'ec';
if (!['ec', 'eu'].includes(SYSTEM)) {
  console.error(`Unknown system "${SYSTEM}" — expected "ec" or "eu"`);
  process.exit(1);
}

const REPO = path.resolve(__dirname, '../..');
const OUT_DIR = path.join(__dirname, 'dist', PAGE);
const ASSETS_DIR = path.join(OUT_DIR, 'assets', SYSTEM);

const twigPath = path.join(OUT_DIR, `${PAGE}.html.twig`);
const dataPath = path.join(OUT_DIR, `${PAGE}.data.js`);
if (!fs.existsSync(twigPath) || !fs.existsSync(dataPath)) {
  console.error(`Missing ${PAGE}.html.twig or ${PAGE}.data.js in ${OUT_DIR}`);
  process.exit(1);
}

// Same Twing 7 setup as src/tools/test-utils/environment.js (twing isn't
// resolvable from the repo root, so borrow test-utils' copy), plus OUT_DIR so
// the page's own composition can be rendered by name.
const { createEnvironment, createFilesystemLoader } = require(
  require.resolve('twing', {
    paths: [path.join(REPO, 'src/tools/test-utils')],
  }),
);
const loader = createFilesystemLoader(fs);
const componentPath = path.join(REPO, 'src/components');
loader.addPath(componentPath);
loader.addPath(componentPath, '@ecl');
loader.addPath(path.join(REPO, 'src/compositions'), '@ecl');
loader.addPath(OUT_DIR);
const environment = createEnvironment(loader);

// --- 1. copy self-hosted assets (styles/scripts/fonts/images) ---
copyPresetAssets(REPO, ASSETS_DIR, SYSTEM);

// --- 2. assemble placeholder data (page-specific) ---
const buildData = require(dataPath);
const data = buildData({
  REPO,
  PAGE_DIR: OUT_DIR,
  ASSETS_DIR,
  SYSTEM,
  req: makeReq(REPO),
  clone,
});

// --- 3. render the rule-derived composition ---
const suffix = SYSTEM === 'eu' ? 'eu' : 'ec';

environment
  .render(`${PAGE}.html.twig`, data)
  .then((bodyHtml) => {
    const colorModesLink =
      suffix === 'ec'
        ? `\n    <link rel="stylesheet" href="assets/${SYSTEM}/styles/ecl-${SYSTEM}-color-modes.css" media="screen" />`
        : '';

    // Page title: page-header's title when it is a plain string, else the page slug.
    const rawTitle = data.page_header && data.page_header.title;
    const title = (typeof rawTitle === 'string' && rawTitle) || PAGE;
    const escapedTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;');

    // Icons are populated at runtime by the Webtools script (required, not optional);
    // CSS/JS/fonts/images are self-hosted. Optional styles load before the main stylesheet.
    // Both module scripts share the deferred queue, so they run in document order.
    const page = `<!doctype html>
<html lang="en" class="no-js">
  <head>
    <meta charset="utf-8" />
    <title>${escapedTitle}</title>
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />

    <script>
      document.documentElement.classList.remove('no-js');
      document.documentElement.classList.add('has-js');
    </script>

    <script
      defer
      src="https://webtools.europa.eu/load.js"
      type="text/javascript"
    ></script>

    <link rel="stylesheet" href="assets/${SYSTEM}/styles/optional/ecl-reset.css" media="screen" />
    <link rel="stylesheet" href="assets/${SYSTEM}/styles/optional/ecl-${SYSTEM}-utilities.css" media="screen" />${colorModesLink}
    <link rel="stylesheet" href="assets/${SYSTEM}/styles/ecl-${SYSTEM}.css" media="screen" />
    <link rel="stylesheet" href="assets/${SYSTEM}/styles/ecl-${SYSTEM}-print.css" media="print" />
  </head>

  <body>
${bodyHtml
  .split('\n')
  .map((l) => (l ? '    ' + l : l))
  .join('\n')}

    <script type="module" src="assets/${SYSTEM}/scripts/ecl-esm-${SYSTEM}.js"></script>
    <script type="module">
      ECL.autoInit();
    </script>
  </body>
</html>
`;

    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.writeFileSync(path.join(OUT_DIR, `${PAGE}.html`), page);
    console.log('Wrote', path.join(OUT_DIR, `${PAGE}.html`));
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
