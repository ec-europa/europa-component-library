#!/usr/bin/env node
/**
 * Downloads the images a page model uses, from a Figma image-fill export
 * (GET /v1/files/:key/images, run by the user with their own token). The URLs
 * in that export are pre-signed: this script needs no token.
 *
 * Images are saved as assets/figma/{imageRef}.{ext} in the page folder, and
 * listed in source/images.json (imageRef -> relative path) for lib/figma.js.
 *
 * Usage: node scripts/static-pages/figma/fetch-images.js <images-export.json> <page>
 */
const fs = require('fs');
const path = require('path');

const EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
};

function usedRefs(model) {
  const refs = new Set();
  const visit = (block) => {
    [block, ...(block.content || [])].forEach(
      (c) => c.imageRef && refs.add(c.imageRef),
    );
    (block.blocks || []).forEach(visit);
    (block.columns || []).forEach((col) => col.blocks.forEach(visit));
  };
  model.sections.forEach(visit);
  return refs;
}

async function main() {
  const [exportFile, page] = process.argv.slice(2);
  if (!exportFile || !page) {
    console.error('Usage: fetch-images.js <images-export.json> <page>');
    process.exit(1);
  }
  const pageDir = path.join(__dirname, '..', 'dist', page);
  const model = JSON.parse(
    fs.readFileSync(path.join(pageDir, 'source/model.json'), 'utf8'),
  );
  const urls = (JSON.parse(fs.readFileSync(exportFile, 'utf8')).meta || {})
    .images;
  if (!urls) {
    throw new Error(
      'No meta.images in the export: is it /v1/files/:key/images?',
    );
  }

  const outDir = path.join(pageDir, 'assets/figma');
  fs.mkdirSync(outDir, { recursive: true });
  const manifest = {};
  const missing = [];
  for (const ref of usedRefs(model)) {
    if (!urls[ref]) {
      missing.push(ref);
      continue;
    }
    const res = await fetch(urls[ref]);
    if (!res.ok) {
      throw new Error(`${ref}: HTTP ${res.status} (URLs expire: export again)`);
    }
    const type = (res.headers.get('content-type') || '').split(';')[0];
    const file = `${ref}.${EXTENSIONS[type] || 'bin'}`;
    fs.writeFileSync(
      path.join(outDir, file),
      Buffer.from(await res.arrayBuffer()),
    );
    manifest[ref] = `assets/figma/${file}`;
    console.log(`OK    ${manifest[ref]} (${type})`);
  }
  fs.writeFileSync(
    path.join(pageDir, 'source/images.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  missing.forEach((ref) => console.log(`MISS  ${ref}: not in the export`));
  console.log(
    `${Object.keys(manifest).length} image(s) saved, ${missing.length} missing`,
  );
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
