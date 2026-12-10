/**
 * Core analysis for the EC `--cm-` token usage report.
 *
 * Compiles the EC preset with Sass and source maps, finds every
 * `var(--cm-x)` in the output and attributes it, through the source map, to
 * the package whose SCSS emitted the declaration. Sass resolves theme maps,
 * @if branches and dynamic keys, so only what actually ships is counted.
 * Token names are captured whole, never searched for by name, so a token
 * can't match inside a longer one.
 */

const fs = require('fs');
const path = require('path');
const { fileURLToPath } = require('url');

const CATEGORIES = ['border', 'surface', 'on-surface'];
const VAR_TOKEN = /var\(\s*(--cm-[A-Za-z0-9-]+)/g;

function tokenCategory(token) {
  // 'on-surface' must be tested before 'surface'.
  return (
    ['on-surface', 'surface', 'border'].find((category) => {
      const prefix = `--cm-${category}`;
      return token === prefix || token.startsWith(`${prefix}-`);
    }) || null
  );
}

function realpath(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return p;
  }
}

function relPath(file, repoRoot) {
  return path.relative(repoRoot, realpath(file)).split(path.sep).join('/');
}

/**
 * Package that owns a file, e.g. src/components/link/link.scss -> "link".
 * Non-component packages get a prefix so they read clearly in the report.
 */
function packageOf(file, repoRoot) {
  const rel = relPath(file, repoRoot).split('/');
  if (rel[0] !== 'src') return rel.join('/');
  const [, area, name] = rel;
  if (area === 'components' || area === 'layout') return name;
  if (area === 'mixins') return `mixins-${name}`;
  if (area === 'utilities') return `utility-${name}`;
  if (area === 'themes') return `theme-${name} (global aliases)`;
  if (area === 'presets') return `preset-${name}`;
  return rel.join('/');
}

// Tokens declared in _custom-properties.scss (comments ignored).
function readDefinitions(customPropertiesFile) {
  const text = fs
    .readFileSync(customPropertiesFile, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
  return new Set(
    [...text.matchAll(/(--cm-[A-Za-z0-9-]+)\s*:/g)].map((m) => m[1]),
  );
}

/* ------------------------------------------------------------------ */
/* Compilation and source maps                                        */
/* ------------------------------------------------------------------ */

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// Decodes source map "mappings" into per-line [genCol, src, srcLine] lists.
function decodeMappings(mappings) {
  const lines = [];
  let src = 0;
  let srcLine = 0;
  mappings.split(';').forEach((lineStr) => {
    const segments = [];
    let genCol = 0;
    lineStr
      .split(',')
      .filter(Boolean)
      .forEach((seg) => {
        const values = [];
        let value = 0;
        let shift = 0;
        for (const ch of seg) {
          const digit = B64.indexOf(ch);
          value += (digit & 31) << shift;
          if (digit & 32) shift += 5;
          else {
            values.push(value & 1 ? -(value >> 1) : value >> 1);
            value = 0;
            shift = 0;
          }
        }
        genCol += values[0];
        if (values.length >= 4) {
          src += values[1];
          srcLine += values[2];
          segments.push([genCol, src, srcLine]);
        }
      });
    lines.push(segments);
  });
  return lines;
}

function loadSass(repoRoot) {
  const sassPath = require.resolve('sass', {
    paths: [
      path.join(repoRoot, 'src/tools/builder'),
      path.join(__dirname, '../../src/tools/builder'), // for test fixtures
    ],
  });
  return require(sassPath);
}

function compileWithMap(sass, entry, loadPaths) {
  const result = sass.compile(entry, {
    loadPaths,
    sourceMap: true,
    style: 'expanded',
    logger: sass.Logger.silent,
  });
  return {
    css: result.css,
    lines: decodeMappings(result.sourceMap.mappings),
    sources: result.sourceMap.sources.map((s) =>
      s.startsWith('file:') ? realpath(fileURLToPath(s)) : s,
    ),
  };
}

// Source file of the closest mapping at or before a CSS position.
function locate(compiled, cssLine, cssCol) {
  for (let l = cssLine; l >= 0; l -= 1) {
    const segs = compiled.lines[l] || [];
    for (let i = segs.length - 1; i >= 0; i -= 1) {
      if (l < cssLine || segs[i][0] <= cssCol) {
        return { file: compiled.sources[segs[i][1]], line: segs[i][2] + 1 };
      }
    }
  }
  return null;
}

/**
 * `{ usage: { token: { pkg: ['file:line'] } }, unmapped }` for every
 * var(--cm-x) in the compiled CSS of the given entries.
 */
function scan(sass, config, entries) {
  const { repoRoot } = config;
  const usage = {};
  const unmapped = [];
  entries.forEach((entry) => {
    const compiled = compileWithMap(sass, entry, config.loadPaths);
    // Sass keeps /* */ comments in its output; blank them, keeping positions.
    const css = compiled.css.replace(/\/\*[\s\S]*?\*\//g, (c) =>
      c.replace(/[^\n]/g, ' '),
    );
    css.split('\n').forEach((lineText, cssLine) => {
      // Token definitions (--cm-x: var(--cm-y)) are not usages.
      if (/^\s*--cm-/.test(lineText)) return;
      [...lineText.matchAll(VAR_TOKEN)].forEach((m) => {
        const loc = locate(compiled, cssLine, m.index);
        if (!loc) {
          unmapped.push({ token: m[1], entry: relPath(entry, repoRoot) });
          return;
        }
        const pkg = packageOf(loc.file, repoRoot);
        const where = `${relPath(loc.file, repoRoot)}:${loc.line}`;
        if (!usage[m[1]]) usage[m[1]] = {};
        if (!usage[m[1]][pkg]) usage[m[1]][pkg] = [];
        if (!usage[m[1]][pkg].includes(where)) usage[m[1]][pkg].push(where);
      });
    });
  });
  return { usage, unmapped };
}

/* ------------------------------------------------------------------ */
/* Overall run                                                        */
/* ------------------------------------------------------------------ */

function defaultConfig(repoRoot) {
  const presetDir = path.join(repoRoot, 'src/presets/ec');
  return {
    repoRoot,
    customPropertiesFile: path.join(
      repoRoot,
      'src/themes/ec/_custom-properties.scss',
    ),
    // Component CSS.
    entries: ['ec.scss', 'ec-print.scss']
      .map((f) => path.join(presetDir, 'src', f))
      .filter((f) => fs.existsSync(f)),
    // Utility classes: only used to flag tokens sites can still use.
    utilityEntries: [path.join(presetDir, 'src/ec-utilities.scss')],
    loadPaths: [path.join(presetDir, 'node_modules')],
  };
}

/**
 * Problems make the report untrustworthy, so the CLI refuses to write it.
 * Undefined tokens are bugs in the components, not in the analysis: they are
 * reported but do not block.
 */
function analyse(config) {
  const sass = loadSass(config.repoRoot);
  const defined = readDefinitions(config.customPropertiesFile);
  const components = scan(sass, config, config.entries);
  const utilities = scan(sass, config, config.utilityEntries);

  // Utility classes can also be pulled into the component entries.
  const usage = {};
  const utilityTokens = new Set(Object.keys(utilities.usage));
  Object.entries(components.usage).forEach(([token, pkgs]) => {
    Object.entries(pkgs).forEach(([pkg, where]) => {
      if (pkg.startsWith('utility-')) {
        utilityTokens.add(token);
        return;
      }
      if (!usage[token]) usage[token] = {};
      usage[token][pkg] = where;
    });
  });

  const undefinedTokens = {};
  Object.keys(usage)
    .filter((token) => !defined.has(token))
    .forEach((token) => {
      undefinedTokens[token] = Object.values(usage[token]).flat();
    });

  const problems = [
    ...[...defined]
      .filter((t) => !tokenCategory(t))
      .map((t) => `Token ${t} has no category (border/surface/on-surface).`),
    ...[...components.unmapped, ...utilities.unmapped].map(
      ({ token, entry }) => `No source map location for ${token} in ${entry}.`,
    ),
  ];

  return {
    defined: [...defined].sort(),
    usage,
    utilityTokens: [...utilityTokens].sort(),
    undefinedTokens,
    problems,
  };
}

module.exports = {
  CATEGORIES,
  tokenCategory,
  decodeMappings,
  defaultConfig,
  analyse,
};
