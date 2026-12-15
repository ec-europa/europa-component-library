// Helpers for a page built from a Figma page model (figma/extract.js).
// Content is read from the model by Figma node id, never retyped.

const fs = require('fs');
const path = require('path');
const { picsumImage } = require('./common.js');

function indexModel(model) {
  const byId = new Map();
  const visit = (block) => {
    if (block.figmaId) {
      byId.set(block.figmaId, block);
    }
    (block.blocks || []).forEach(visit);
    (block.columns || []).forEach((c) => c.blocks.forEach(visit));
  };
  model.sections.forEach(visit);
  return (id) => {
    const block = byId.get(id);
    if (!block) {
      throw new Error(
        `Figma node ${id} is not in the model: was it re-extracted from a newer export?`,
      );
    }
    return block;
  };
}

// Text, image and icon items of a block and of everything inside it, in order.
function contentOf(block) {
  if (block.type === 'text') {
    return [{ kind: 'text', ...block }];
  }
  if (block.type === 'image') {
    return [{ kind: 'image', ...block }];
  }
  return [
    ...(block.content || []),
    ...(block.blocks || []).flatMap(contentOf),
    ...(block.columns || []).flatMap((c) => c.blocks.flatMap(contentOf)),
  ];
}

// Figma line breaks are layout, not content.
const texts = (block) =>
  contentOf(block)
    .filter((c) => c.kind === 'text')
    .map((c) => c.text.replace(/\s*\n\s*/g, ' '));
const textsWhere = (block, pathPattern) =>
  contentOf(block)
    .filter((c) => c.kind === 'text' && pathPattern.test(c.path))
    .map((c) => c.text.replace(/\s*\n\s*/g, ' '));
const icons = (block) => contentOf(block).filter((c) => c.kind === 'icon');
const images = (block) => contentOf(block).filter((c) => c.kind === 'image');

// Content items split into repeated parts (cards, slides), each starting at an
// item that passes `isStart` (each card's image, say). Items before the first
// start are left out: read them by order.
function splitAt(items, isStart) {
  const parts = [];
  items.forEach((c) => {
    if (isStart(c)) {
      parts.push([]);
    }
    if (parts.length) {
      parts.at(-1).push(c);
    }
  });
  return parts;
}

// Downloaded Figma image (figma/fetch-images.js) when there is one, else picsum
// at the Figma size.
function imageSource(pageDir, image, seed) {
  const manifest = path.join(pageDir, 'source/images.json');
  const local = fs.existsSync(manifest)
    ? JSON.parse(fs.readFileSync(manifest, 'utf8'))[image.imageRef]
    : null;
  return local || picsumImage(seed, image.width, image.height);
}

// Phosphor component names are PascalCase: CalendarBlank -> calendar-blank.
const phosphor = (figmaName, extra = {}) => ({
  name: figmaName.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase(),
  family: 'phosphor',
  ...extra,
});

// Row columns for `{% for item in row %}` in Twig: span, ECL component, data.
// Pass `component` when the blocks aren't known components (block.ecl unset).
const rowItems = (row, build, component) =>
  row.columns.map((column) => {
    const block = column.blocks[0];
    return {
      span: column.span,
      component: component || block.ecl,
      data: build(block),
    };
  });

module.exports = {
  indexModel,
  contentOf,
  texts,
  textsWhere,
  icons,
  images,
  imageSource,
  phosphor,
  rowItems,
  splitAt,
};
