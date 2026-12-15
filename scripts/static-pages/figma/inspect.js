#!/usr/bin/env node
/**
 * Prints a page model (extract.js) as an indented outline, one line per block
 * or content item, with the Figma ids to use in {page}.data.js.
 *
 * Usage: node scripts/static-pages/figma/inspect.js <model.json> [node-id] [--nested]
 *   node-id: only that block. --nested: also list each component's nested
 *   instances and their properties.
 */
const fs = require('fs');

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--') && a.endsWith('.json'));
const only = args.find((a) => !a.startsWith('--') && a !== file);
const showNested = args.includes('--nested');
if (!file) {
  console.error('Usage: inspect.js <model.json> [node-id] [--nested]');
  process.exit(1);
}
const model = JSON.parse(fs.readFileSync(file, 'utf8'));

const cut = (text, n = 70) =>
  text.length > n ? `${text.slice(0, n - 1)}…` : text;
const oneLine = (text) => text.replace(/\s*\n\s*/g, ' ');
const props = (p) =>
  Object.keys(p).length
    ? ` {${Object.entries(p)
        .map(([k, v]) => `${k}=${v}`)
        .join(', ')}}`
    : '';

function item(c, pad) {
  if (c.kind === 'text') {
    const style = c.textStyle || `${c.fontSize}px`;
    return `${pad}"${cut(oneLine(c.text))}" (${style}) ${c.path}`;
  }
  if (c.kind === 'icon') {
    return `${pad}icon ${c.name}${c.drawn ? ' (drawn)' : ''} ${c.path}`;
  }
  return `${pad}image ${c.width}x${c.height} at ${c.x},${c.y} ${c.path}`;
}

function print(block, depth) {
  const pad = '  '.repeat(depth);
  const id = block.figmaId ? ` ${block.figmaId}` : '';
  switch (block.type) {
    case 'section':
    case 'group':
      console.log(
        `${pad}${block.type}${id} "${block.figmaName}"${block.background ? ` bg ${block.background}` : ''}`,
      );
      block.blocks.forEach((b) => print(b, depth + 1));
      break;
    case 'row':
      console.log(
        `${pad}row${id} "${block.figmaName}" spans ${block.columns.map((c) => c.span).join('+')}`,
      );
      block.columns.forEach((c, i) => {
        console.log(`${pad}  column ${i + 1} (span ${c.span})`);
        c.blocks.forEach((b) => print(b, depth + 2));
      });
      break;
    case 'text':
      console.log(item({ ...block, kind: 'text', path: '' }, pad) + id);
      break;
    case 'image':
      console.log(
        `${pad}image${id} "${block.figmaName}" ${block.width}x${block.height}`,
      );
      break;
    default:
      console.log(
        `${pad}component${id} "${block.figmaComponent}"${block.ecl ? ` → ${block.ecl}` : ''} ${block.width}x${block.height}${block.spansFrame ? ` full-frame bg ${block.background}` : ''}${props(block.properties)}`,
      );
      if (showNested) {
        block.nested.forEach((n) =>
          console.log(
            `${pad}  ~ ${n.component}${n.count ? ` ×${n.count}` : ''}${props(n.properties)}`,
          ),
        );
      }
      block.content.forEach((c) => console.log(item(c, `${pad}  `)));
  }
}

const find = (blocks) => {
  for (const b of blocks) {
    if (b.figmaId === only) {
      return b;
    }
    const inner = find([
      ...(b.blocks || []),
      ...(b.columns || []).flatMap((c) => c.blocks),
    ]);
    if (inner) {
      return inner;
    }
  }
  return null;
};

if (only) {
  const block = find(model.sections);
  if (!block) {
    console.error(`${only} is not a block of the model`);
    process.exit(1);
  }
  print(block, 0);
} else {
  console.log(
    `${model.source.frame} (${model.source.width}px, ${model.source.file})`,
  );
  model.sections.forEach((s) => print(s, 0));
}
