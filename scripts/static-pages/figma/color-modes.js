#!/usr/bin/env node
/**
 * The EC colour mode of each part of a Figma export: the frame's children and
 * every node that sets a variable mode.
 *
 * - Named: with a variables export (GET /v1/files/:key/variables/local, scope
 *   file_variables:read, Enterprise plan), a mode named like an ECL colour mode
 *   ('Priority/Orange' -> orange) is read directly.
 * - Inferred: the nodes export gives mode ids only, but Figma resolves bound
 *   colours in the active mode. A colour is evidence for an ECL mode when one
 *   of that mode's tokens takes it and the default doesn't
 *   (ecl-ec-color-modes.css against ecl-ec.css). No such colour: neutral.
 * Semi-transparent paints are left out: their displayed colour isn't a token's.
 * Each part's own background is matched to the ecl-u-bg-* utilities that give
 * it in that mode.
 *
 * Usage: node scripts/static-pages/figma/color-modes.js <export.json>
 *   [--variables <variables.json>] [--node <id>]
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '../../..');
const CSS = path.join(
  REPO,
  'src/presets/ec/dist/styles/ecl-ec-color-modes.css',
);

const args = process.argv.slice(2);
const option = (name) =>
  args.includes(name) ? args[args.indexOf(name) + 1] : null;
const input = args.find(
  (a, i) => !a.startsWith('--') && !String(args[i - 1]).startsWith('--'),
);
const nodeArg = option('--node');
const variablesFile = option('--variables');
if (!input) {
  console.error(
    'Usage: color-modes.js <export.json> [--node <id>] [--variables <file>]',
  );
  process.exit(1);
}
if (!fs.existsSync(CSS)) {
  console.error(`Missing ${CSS}: build the EC preset first.`);
  process.exit(1);
}

const toHex = ({ r, g, b }) =>
  `#${[r, g, b]
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

// Base custom properties, to resolve var() chains (--cm-* -> --c-* -> --ecl-color-*).
const base = fs.readFileSync(
  path.join(REPO, 'src/presets/ec/dist/styles/ecl-ec.css'),
  'utf8',
);
const props = new Map(
  [...base.matchAll(/(--[\w-]+):([^;}]+)/g)].map(([, k, v]) => [k, v.trim()]),
);
const resolve = (value, depth = 0) => {
  const hex = value.match(/^#[0-9a-f]{6}\b/i);
  if (hex) {
    return hex[0].toLowerCase();
  }
  const ref = value.match(/^var\((--[\w-]+)/);
  return ref && props.has(ref[1]) && depth < 5
    ? resolve(props.get(ref[1]), depth + 1)
    : null;
};
// Token -> colour, for the declarations in a CSS block.
const tokens = (body) =>
  new Map(
    [...body.matchAll(/(--cm-[\w-]+):([^;}]+)/g)]
      .map(([, k, v]) => [k, resolve(v.trim())])
      .filter(([, v]) => v),
  );

// ECL colour mode -> its tokens (the defaults with its overrides). 'default'
// (no colour mode) gets a colour when most modes change the token holding it.
const defaults = tokens(base);
const css = fs.readFileSync(CSS, 'utf8');
const modes = new Map();
for (const [, name, body] of css.matchAll(
  /\.ecl-color-mode--([a-z-]+)\{([^}]*)\}/g,
)) {
  modes.set(name, new Map([...(modes.get(name) || defaults), ...tokens(body)]));
}
const modesWith = (hex) => {
  const found = [...modes]
    .filter(([, own]) =>
      [...own].some(([t, v]) => v === hex && defaults.get(t) !== hex),
    )
    .map(([name]) => name);
  const defaultSpecific = [...defaults].some(
    ([t, v]) =>
      v === hex &&
      [...modes.values()].filter((own) => own.get(t) !== hex).length >
        modes.size / 2,
  );
  return defaultSpecific ? [...found, 'default'] : found;
};

const data = JSON.parse(fs.readFileSync(input, 'utf8'));
const entry = data.nodes[nodeArg || Object.keys(data.nodes)[0]];
const isShown = (n) => n.visible !== false && (n.opacity ?? 1) > 0;

// A part: the frame itself, each of its children, and each node setting a mode.
const parts = [];
const walk = (node, part, inherited, depth) => {
  if (!isShown(node)) {
    return;
  }
  const own = node.explicitVariableModes || {};
  const modeIds = { ...inherited, ...own };
  let current = part;
  if (depth <= 1 || Object.keys(own).length) {
    current = { node, modeIds, colours: new Set() };
    parts.push(current);
  }
  [...(node.fills || []), ...(node.strokes || [])]
    .filter((p) => p.type === 'SOLID' && p.visible !== false)
    .filter((p) => (p.opacity ?? 1) === 1 && (p.color.a ?? 1) === 1)
    .filter((p) => p.boundVariables && p.boundVariables.color)
    .forEach((p) => current.colours.add(toHex(p.color)));
  (node.children || []).forEach((c) => walk(c, current, modeIds, depth + 1));
};
walk(entry.document, null, {}, 0);

const guess = (colours) => {
  const scores = new Map();
  const evidence = [];
  colours.forEach((hex) => {
    const owners = modesWith(hex);
    if (!owners.length || owners.length > modes.size / 2) {
      return;
    }
    evidence.push(`${hex}(${owners.length === 1 ? owners[0] : owners.length})`);
    owners.forEach((name) =>
      scores.set(name, (scores.get(name) || 0) + 1 / owners.length),
    );
  });
  const ranked = [...scores].sort((a, b) => b[1] - a[1]);
  return { best: ranked[0], second: ranked[1], evidence };
};

// Collection id -> { name, modes: modeId -> name }, from the variables export.
const collections = new Map();
if (variablesFile) {
  const { meta } = JSON.parse(fs.readFileSync(variablesFile, 'utf8'));
  Object.values(meta.variableCollections).forEach((c) =>
    collections.set(c.id, {
      name: c.name,
      modes: new Map(c.modes.map((m) => [m.modeId, m.name])),
    }),
  );
}
const modeName = (collectionId, modeId) => {
  const c = collections.get(collectionId);
  return c && c.modes.get(modeId) ? `${c.name}: ${c.modes.get(modeId)}` : null;
};
// 'Priority/Blue Electric' -> blue-electric, 'Default' -> default.
const eclMode = (name) => {
  const slug = name
    .split(': ')
    .pop()
    .split('/')
    .pop()
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');
  return slug === 'default' || modes.has(slug) ? slug : null;
};

// Background utilities (ecl-u-bg-*) and the token each one sets.
const utilities = [
  ...fs
    .readFileSync(
      path.join(
        REPO,
        'src/presets/ec/dist/styles/optional/ecl-ec-utilities.css',
      ),
      'utf8',
    )
    .matchAll(/\.(ecl-u-bg-[\w-]+)\{background-color:var\((--cm-[\w-]+)\)/g),
].map(([, cls, token]) => [cls, token]);
// The part's own opaque background, and the utilities giving it in `mode`.
const background = (node, mode) => {
  const fill = (node.fills || []).find(
    (p) =>
      p.type === 'SOLID' &&
      p.visible !== false &&
      (p.opacity ?? 1) === 1 &&
      (p.color.a ?? 1) === 1,
  );
  if (!fill) {
    return '';
  }
  const hex = toHex(fill.color);
  if (hex === '#ffffff') {
    return '';
  }
  const own = modes.get(mode) || defaults;
  const classes = utilities
    .filter(([, token]) => own.get(token) === hex)
    .map(([cls]) => cls);
  return ` bg ${hex}${classes.length ? ` = ${classes.join(', ')}` : ''}`;
};

// Mode ids the variables export doesn't name, for reference.
const unnamedModes = (ids) =>
  Object.entries(ids)
    .filter(([k, v]) => !modeName(k, v))
    .map(([k, v]) => `${k.split('/').pop()}=${v}`);

// One line per part; identical parts (repeated cards) are merged.
const lines = new Map();
parts.forEach(({ node, modeIds, colours }) => {
  const { best, second, evidence } = guess(colours);
  const tie = second && second[1] >= best[1];
  const named = Object.entries(modeIds)
    .map(([k, v]) => modeName(k, v))
    .map((name) => name && eclMode(name))
    .find(Boolean);
  let mode = best && !tie ? best[0] : null;
  let verdict = !best
    ? 'neutral'
    : `${best[0]}${tie ? ` or ${second[0]}` : ''} (inferred)`;
  if (named) {
    mode = named;
    verdict =
      best && best[0] !== named && !tie
        ? `${named} (named), but some colours are ${best[0]}'s: part of it uses another mode, check the render`
        : `${named} (named)`;
  }
  const unnamed = unnamedModes(modeIds);
  const line = `${node.name}: ${verdict}${background(node, mode)}${
    evidence.length ? ` [${evidence.join(' ')}]` : ''
  }${unnamed.length ? ` {${unnamed.join(' ')}}` : ''}`;
  const seen = lines.get(line);
  if (seen) {
    seen.count += 1;
  } else {
    lines.set(line, { id: node.id, count: 1 });
  }
});
console.log(
  'Per part: mode [colour(the only mode with it, or how many modes have it)] bg = utility {unnamed mode ids}',
);
lines.forEach(({ id, count }, line) =>
  console.log(`${id} ${line}${count > 1 ? ` (×${count})` : ''}`),
);
