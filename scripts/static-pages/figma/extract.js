#!/usr/bin/env node
/**
 * Turns a Figma REST export (GET /v1/files/:key/nodes?ids=…) into a page model:
 * layout, components with their properties and displayed content, and flags.
 * It doesn't decide ECL parameters or content slots: the AI does that from the
 * model and the components' READMEs.
 *
 * Only what is displayed counts: a node is ignored when it or any ancestor is
 * hidden (visible: false or opacity 0).
 *
 * Usage: node scripts/static-pages/figma/extract.js <export.json> [--node <id>] [--out <model.json>]
 */
const fs = require('fs');
const path = require('path');

const KNOWN = require('./known-components.json');

// Override fields that are content or sizing, not a deviation from the component.
const BENIGN_OVERRIDES = new Set([
  'characters',
  'characterStyleOverrides',
  'styleOverrideTable',
  'lineIndentations',
  'lineTypes',
  'componentProperties',
  'width',
  'height',
  'layoutAlign',
  'layoutGrow',
  'counterAxisSizingMode',
  'primaryAxisSizingMode',
  'transitionNodeID',
  'transitionDuration',
  'transitionEasing',
  'textAutoResize',
  'explicitVariableModes', // kept on the model, see color-modes.js
  'pluginData', // plugin bookkeeping (html-to-figma captures)
  'sharedPluginData',
  'name',
  'locked',
  'exportSettings',
]);
// Overridden fields, reported per instance by kind of change.
const OVERRIDE_GROUPS = [
  [
    'text style',
    /^(text$|font|italic|letterSpacing|lineHeight|openTypeFlags|textDecoration|textCase|paragraph|inheritTextStyleId)/,
  ],
  [
    'colour',
    /^(fills|strokes|boundVariables|inherit\w*StyleId|opacity|effects)/,
  ],
  ['shape', /(Radius|StrokeWeight|strokeWeight)/i],
  [
    'layout',
    /^(padding|itemSpacing|\w*AlignItems|layoutPositioning|clipsContent)/,
  ],
];
const overrideGroup = (field) =>
  (OVERRIDE_GROUPS.find(([, re]) => re.test(field)) || [field])[0];
// Library icons go up to 48 px (quiz cards); hand-drawn shapes above 32 px
// are illustrations or logos.
const ICON_MAX_SIZE = 48;
const DRAWN_ICON_MAX_SIZE = 32;

function parseArgs(argv) {
  const args = { input: null, node: null, out: null };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--node') {
      args.node = argv[(i += 1)];
    } else if (argv[i] === '--out') {
      args.out = argv[(i += 1)];
    } else {
      args.input = argv[i];
    }
  }
  if (!args.input) {
    console.error(
      'Usage: extract.js <export.json> [--node <id>] [--out <model.json>]',
    );
    process.exit(1);
  }
  return args;
}

const isShown = (n) => n.visible !== false && (n.opacity ?? 1) > 0;
const isWhite = ({ r, g, b }) => r === 1 && g === 1 && b === 1;
const toHex = ({ r, g, b }) =>
  `#${[r, g, b]
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
const showsText = (n) =>
  isShown(n) &&
  ((n.type === 'TEXT' && n.characters.trim()) ||
    (n.children || []).some(showsText));
// A small instance, unless it displays text (a short link or tag label).
const isIcon = (n) =>
  n.type === 'INSTANCE' &&
  n.absoluteBoundingBox &&
  n.absoluteBoundingBox.width <= ICON_MAX_SIZE &&
  n.absoluteBoundingBox.height <= ICON_MAX_SIZE &&
  !showsText(n);
// A small frame drawing a shape by hand (detached from the icon library):
// its layer name is all there is to identify it.
const isDrawnIcon = (n) =>
  (n.type === 'FRAME' || n.type === 'GROUP') &&
  n.absoluteBoundingBox &&
  n.absoluteBoundingBox.width <= DRAWN_ICON_MAX_SIZE &&
  n.absoluteBoundingBox.height <= DRAWN_ICON_MAX_SIZE &&
  (n.children || []).length > 0 &&
  (n.children || []).every((c) =>
    ['VECTOR', 'BOOLEAN_OPERATION', 'ELLIPSE', 'STAR', 'POLYGON'].includes(
      c.type,
    ),
  );
const hasImageFill = (n) =>
  (n.fills || []).some((f) => f.type === 'IMAGE' && f.visible !== false);
// Fills are painted in order: the last visible image is on top.
function imageInfo(node) {
  const box = node.absoluteBoundingBox;
  const fill = node.fills
    .filter((f) => f.type === 'IMAGE' && f.visible !== false)
    .at(-1);
  return {
    width: Math.round(box.width),
    height: Math.round(box.height),
    imageRef: fill.imageRef,
    scaleMode: fill.scaleMode,
  };
}

// Children and later siblings paint over a node: an image fully covered by a
// later image isn't displayed. Boxes are only used here.
function dropCovered(content) {
  const covers = (a, b) =>
    a.x <= b.x + 1 &&
    a.y <= b.y + 1 &&
    a.x + a.width >= b.x + b.width - 1 &&
    a.y + a.height >= b.y + b.height - 1;
  return content
    .filter(
      (c, i) =>
        c.kind !== 'image' ||
        !content
          .slice(i + 1)
          .some((d) => d.kind === 'image' && covers(d.box, c.box)),
    )
    .map(({ box, ...c }) => c);
}

// Private building blocks ('.Base_Tag', '_Item') and utility layers
// ('🎛 Spacer') carry no display setting a designer picks.
const isUtility = (name) => /^[^A-Za-z0-9]/.test(name) || /spacer/i.test(name);

function createContext(entry) {
  const { components = {}, componentSets = {}, styles = {} } = entry;
  const flags = [];
  const notesReported = new Set();

  const componentInfo = (instance) => {
    const comp = components[instance.componentId] || {};
    const set = comp.componentSetId ? componentSets[comp.componentSetId] : null;
    return {
      key: (set && set.key) || comp.key,
      name: (set && set.name) || comp.name || instance.name,
      variant: comp.name,
    };
  };

  const flag = (category, kind, node, message, extra = {}) =>
    flags.push({
      category,
      kind,
      figmaId: node.id,
      figmaName: node.name,
      message,
      ...extra,
    });

  const frameWidth = entry.document.absoluteBoundingBox.width;
  return { styles, flags, notesReported, componentInfo, flag, frameWidth };
}

function textInfo(node, ctx) {
  const style = node.style || {};
  const textStyle =
    node.styles && node.styles.text && ctx.styles[node.styles.text];
  return {
    text: node.characters.trim(),
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    textStyle: textStyle ? textStyle.name : null,
    tokenised: Boolean(
      textStyle ||
      (node.boundVariables && Object.keys(node.boundVariables).length),
    ),
  };
}

// Displayed text, icons and images of an instance, in document order, with
// their layer-name path relative to it (context for the AI, not a contract).
function instanceContent(instance, ctx) {
  const content = [];
  const nodes = [];
  const walk = (node, parts) => {
    (node.children || []).forEach((child) => {
      if (!isShown(child)) {
        return;
      }
      const p = [...parts, child.name];
      nodes.push({ node: child, path: p.join('/') });
      if (child.type === 'TEXT') {
        const info = textInfo(child, ctx);
        if (info.text) {
          delete info.tokenised;
          content.push({ kind: 'text', path: p.join('/'), ...info });
        }
      } else if (hasImageFill(child)) {
        content.push({
          kind: 'image',
          path: p.join('/'),
          ...imageInfo(child),
          // Position in the instance: paint order isn't reading order.
          x: Math.round(
            child.absoluteBoundingBox.x - instance.absoluteBoundingBox.x,
          ),
          y: Math.round(
            child.absoluteBoundingBox.y - instance.absoluteBoundingBox.y,
          ),
          box: child.absoluteBoundingBox,
        });
      } else if (isIcon(child)) {
        content.push({
          kind: 'icon',
          path: p.join('/'),
          name: ctx.componentInfo(child).name,
        });
        return;
      } else if (isDrawnIcon(child)) {
        content.push({
          kind: 'icon',
          path: p.join('/'),
          name: child.name,
          drawn: true,
        });
        ctx.flag(
          'page',
          'drawn-icon',
          instance,
          `Icon '${child.name}' is drawn by hand, not a library icon.`,
          { path: p.join('/') },
        );
        return;
      }
      walk(child, p);
    });
  };
  walk(instance, []);
  return { content: dropCovered(content), nodes };
}

// One flag per instance: how many displayed layers each kind of override
// touches (an image swap is content, not an override).
function checkOverrides(instance, nodes, ctx) {
  const byId = new Map(nodes.map((d) => [d.node.id, d]));
  byId.set(instance.id, { node: instance, path: '' });
  const layers = new Map(); // group -> Set of layer ids
  byId.forEach(({ node }) => {
    if (node.type !== 'INSTANCE') {
      return;
    }
    (node.overrides || []).forEach((o) => {
      const target = byId.get(o.id);
      if (!target) {
        return; // hidden node
      }
      const imageOnly = (target.node.fills || []).every(
        (fill) => fill.type === 'IMAGE',
      );
      o.overriddenFields
        .filter((f) => !BENIGN_OVERRIDES.has(f))
        .filter((f) => !(f === 'fills' && imageOnly))
        .forEach((f) => {
          const group = overrideGroup(f);
          layers.set(group, (layers.get(group) || new Set()).add(o.id));
        });
    });
  });
  if (layers.size) {
    const overrides = Object.fromEntries(
      [...layers].map(([group, ids]) => [group, ids.size]),
    );
    const detail = Object.entries(overrides)
      .map(([group, n]) => `${group} (${n} layer${n > 1 ? 's' : ''})`)
      .join(', ');
    const { name } = ctx.componentInfo(instance);
    ctx.flag('page', 'override', instance, `'${name}' overrides ${detail}.`, {
      overrides,
    });
  }
}

// Component properties, plus the variant values from the variant's name
// ('Hierarchy=Primary, State=Enabled') when the instance doesn't list them.
function propertiesOf(instance, ctx) {
  const properties = {};
  const { variant } = ctx.componentInfo(instance);
  (variant || '').split(/,\s*/).forEach((pair) => {
    const [k, v] = pair.split('=');
    if (v !== undefined) {
      properties[k.trim()] = v.trim();
    }
  });
  Object.entries(instance.componentProperties || {}).forEach(([k, p]) => {
    if (p.type !== 'INSTANCE_SWAP') {
      properties[k.split('#')[0]] = p.value;
    }
  });
  return properties;
}

// An instance as wide as the frame, with its own background: a candidate for
// the component's full-width option (sections drawn edge to edge on white
// don't count).
function fullBleed(instance, ctx) {
  const box = instance.absoluteBoundingBox;
  const fill = (instance.fills || []).find(
    (f) => f.type === 'SOLID' && f.visible !== false && !isWhite(f.color),
  );
  return box.width >= ctx.frameWidth - 1 && fill
    ? { spansFrame: true, background: toHex(fill.color) }
    : {};
}

function mapInstance(instance, ctx) {
  const info = ctx.componentInfo(instance);
  const known = KNOWN[info.key] || null;
  const box = instance.absoluteBoundingBox;
  const properties = propertiesOf(instance, ctx);
  const { content, nodes } = instanceContent(instance, ctx);
  // Inner building blocks often carry the display settings (theme, text size…).
  // Identical ones (the links of repeated cards) are listed once, with a count.
  const nested = new Map();
  nodes
    .filter(({ node }) => node.type === 'INSTANCE' && !isIcon(node))
    .map(({ node, path: p }) => ({
      path: p,
      component: ctx.componentInfo(node).name,
      properties: propertiesOf(node, ctx),
    }))
    .filter((n) => Object.keys(n.properties).length && !isUtility(n.component))
    .forEach((n) => {
      const k = JSON.stringify([n.component, n.properties]);
      if (nested.has(k)) {
        nested.get(k).count = (nested.get(k).count || 1) + 1;
      } else {
        nested.set(k, n);
      }
    });

  if (!known) {
    ctx.flag(
      'identify',
      'unknown-component',
      instance,
      `'${info.name}' is not a known component: the AI must identify it.`,
      { key: info.key },
    );
  }
  ((known && known.notes) || []).forEach((note) => {
    if (!ctx.notesReported.has(note)) {
      ctx.notesReported.add(note);
      ctx.flag('library', 'library-drift', instance, note);
    }
  });
  checkOverrides(instance, nodes, ctx);

  return {
    type: 'component',
    figmaId: instance.id,
    figmaComponent: info.name,
    figmaVariant: info.variant,
    figmaKey: info.key,
    ecl: known ? known.ecl : null,
    width: Math.round(box.width),
    height: Math.round(box.height),
    properties,
    nested: [...nested.values()],
    ...fullBleed(instance, ctx),
    ...(instance.explicitVariableModes && {
      variableModes: instance.explicitVariableModes,
    }),
    content,
  };
}

// White counts as no background. Returns the background hex, if any.
function checkFrameFill(node, ctx) {
  const fill = (node.fills || []).find(
    (f) => f.type === 'SOLID' && f.visible !== false && !isWhite(f.color),
  );
  if (!fill) {
    return null;
  }
  const bound =
    (fill.boundVariables && fill.boundVariables.color) ||
    (node.boundVariables && node.boundVariables.fills);
  if (!bound) {
    ctx.flag(
      'page',
      'unbound-colour',
      node,
      `Background colour ${toHex(fill.color)} is not bound to a token.`,
    );
  }
  // Semi-transparent fills keep their opacity: '#fff3e9 50%'.
  const opacity = (fill.opacity ?? 1) * (fill.color.a ?? 1);
  return opacity < 1
    ? `${toHex(fill.color)} ${Math.round(opacity * 100)}%`
    : toHex(fill.color);
}

function mapText(node, ctx) {
  const info = textInfo(node, ctx);
  if (!info.tokenised) {
    ctx.flag(
      'page',
      'untokenised-text',
      node,
      'Text has no text style or bound variable.',
    );
  }
  delete info.tokenised;
  return { type: 'text', figmaId: node.id, ...info };
}

// 12-column span from the item's share of the row, gaps included. Children
// with no content (separators, spacers) aren't columns.
function mapRow(node, children, ctx) {
  const gap = node.itemSpacing || 0;
  const items = children
    .map((child) => ({ child, blocks: mapNode(child, ctx) }))
    .filter(({ blocks }) => blocks.length);
  const widths = items.map(({ child }) => child.absoluteBoundingBox.width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
  const columns = items.map(({ blocks }, i) => ({
    span: Math.round((12 * (widths[i] + gap)) / (total + gap)),
    blocks,
  }));
  const spans = columns.map((c) => c.span);
  if (spans.reduce((a, b) => a + b, 0) !== 12) {
    ctx.flag(
      'page',
      'grid',
      node,
      `Row widths do not fit the 12-column grid (spans: ${spans.join('+')}).`,
    );
  }
  return { type: 'row', figmaId: node.id, figmaName: node.name, gap, columns };
}

const imageBlock = (node) => ({
  type: 'image',
  figmaId: node.id,
  figmaName: node.name,
  ...imageInfo(node),
});

function mapNode(node, ctx) {
  if (!isShown(node)) {
    return [];
  }
  if (node.type === 'INSTANCE') {
    return [mapInstance(node, ctx)];
  }
  if (node.type === 'TEXT') {
    return node.characters.trim() ? [mapText(node, ctx)] : [];
  }
  const isContainer = node.type === 'FRAME' || node.type === 'GROUP';
  const image = hasImageFill(node) ? [imageBlock(node)] : [];
  if (!isContainer && image.length) {
    return image;
  }
  if (!isContainer) {
    ctx.flag(
      'page',
      'loose-shape',
      node,
      `Loose ${node.type} outside any component.`,
    );
    return [];
  }
  checkFrameFill(node, ctx);
  const children = (node.children || []).filter(isShown);
  if (node.layoutMode === 'HORIZONTAL' && children.length > 1) {
    return [...image, mapRow(node, children, ctx)];
  }
  const blocks = [...image, ...children.flatMap((c) => mapNode(c, ctx))];
  // Keep the frame (and its name, an identification hint) around several blocks.
  return blocks.length > 1
    ? [{ type: 'group', figmaId: node.id, figmaName: node.name, blocks }]
    : blocks;
}

function checkViewports(sections, ctx) {
  const byViewport = new Map();
  const visit = (block) => {
    const viewport = Object.entries(block.properties || {}).find(([k]) =>
      /viewport/i.test(k),
    );
    if (viewport) {
      if (!byViewport.has(viewport[1])) {
        byViewport.set(viewport[1], new Set());
      }
      byViewport.get(viewport[1]).add(block.figmaComponent);
    }
    (block.blocks || []).forEach(visit);
    (block.columns || []).forEach((c) => c.blocks.forEach(visit));
  };
  sections.forEach(visit);
  if (byViewport.size > 1) {
    const detail = [...byViewport]
      .map(([v, names]) => `${v}: ${[...names].join(', ')}`)
      .join(' | ');
    ctx.flags.push({
      category: 'advisory',
      kind: 'mixed-viewports',
      message: `Components use different Viewport variants (${detail}).`,
    });
  }
}

function extract(data, nodeId) {
  const id = nodeId || Object.keys(data.nodes)[0];
  const entry = data.nodes[id];
  if (!entry) {
    throw new Error(`Node ${id} not found in export`);
  }
  const root = entry.document;
  const ctx = createContext(entry);

  const sections = (root.children || []).filter(isShown).map((child) => {
    if (child.type === 'INSTANCE') {
      return mapInstance(child, ctx);
    }
    const background = checkFrameFill(child, ctx);
    return {
      type: 'section',
      figmaId: child.id,
      figmaName: child.name,
      ...(background && { background }),
      blocks: (child.children || []).flatMap((c) => mapNode(c, ctx)),
    };
  });
  checkViewports(sections, ctx);

  return {
    source: {
      file: data.name,
      lastModified: data.lastModified,
      nodeId: id,
      frame: root.name,
      width: root.absoluteBoundingBox.width,
    },
    sections,
    flags: ctx.flags,
  };
}

function summary(model) {
  const lines = [
    `${model.source.frame}: ${model.sections.length} top-level blocks, ${model.flags.length} flags`,
  ];
  const byCategory = {};
  model.flags.forEach((f) => {
    (byCategory[f.category] ||= []).push(f);
  });
  Object.entries(byCategory).forEach(([category, flags]) => {
    lines.push(`\n[${category}] ${flags.length}`);
    const grouped = new Map();
    flags.forEach((f) => {
      const k = `${f.kind}: ${f.message}`;
      grouped.set(k, (grouped.get(k) || 0) + 1);
    });
    grouped.forEach((n, k) => lines.push(`  ${n > 1 ? `${n}× ` : ''}${k}`));
  });
  return lines.join('\n');
}

if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  const model = extract(
    JSON.parse(fs.readFileSync(path.resolve(args.input), 'utf8')),
    args.node,
  );
  const json = `${JSON.stringify(model, null, 2)}\n`;
  if (args.out) {
    fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
    fs.writeFileSync(path.resolve(args.out), json);
  } else {
    process.stdout.write(json);
  }
  console.error(summary(model));
}

module.exports = { extract };
