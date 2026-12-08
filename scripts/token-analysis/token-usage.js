/**
 * Core analysis for the EC `--cm-` token usage report.
 *
 * Two independent analyses are run and must agree before a report is trusted:
 *
 *  1. Source scan: reads the SCSS sources. A token counts as used by a package
 *     when `var(--cm-x)` is written in one of its files, or when a theme
 *     variables map key holding `--cm-x` is passed to the package by the
 *     preset AND the package actually reads that key.
 *  2. Compiled CSS: compiles the preset with Sass and source maps, finds every
 *     `var(--cm-x)` in the output and attributes it, via the source map, to
 *     the package whose file emitted the declaration.
 *
 * Token names are always captured whole with a regex and then looked up,
 * never searched for by name, so a token can't match inside a longer one.
 */

const fs = require('fs');
const path = require('path');
const { fileURLToPath } = require('url');

const CATEGORIES = ['border', 'surface', 'on-surface'];
const TOKEN_NAME = /--cm-[A-Za-z0-9-]+/g;
const VAR_TOKEN = /var\(\s*(--cm-[A-Za-z0-9-]+)/g;

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function tokenCategory(token) {
  // 'on-surface' must be tested before 'surface'.
  return (
    ['on-surface', 'surface', 'border'].find((category) => {
      const prefix = `--cm-${category}`;
      return token === prefix || token.startsWith(`${prefix}-`);
    }) || null
  );
}

// Blank out comments while keeping line/column positions intact.
function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, before) =>
      before.padEnd(m.length, ' '),
    );
}

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) if (text.charCodeAt(i) === 10) line += 1;
  return line;
}

function listScssFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    if (['node_modules', 'build', 'dist'].includes(entry.name)) return;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listScssFiles(full));
    else if (entry.name.endsWith('.scss')) out.push(full);
  });
  return out.sort();
}

function realpath(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return p;
  }
}

/**
 * Package that owns a file, e.g. src/components/link/link.scss -> "link".
 * Non-component packages get a prefix so they read clearly in the report.
 */
function packageOf(file, repoRoot) {
  const rel = path.relative(repoRoot, realpath(file)).split(path.sep);
  if (rel[0] !== 'src') return rel.join('/');
  const [, area, name] = rel;
  if (area === 'components' || area === 'layout') return name;
  if (area === 'mixins') return `mixins-${name}`;
  if (area === 'utilities') return `utility-${name}`;
  if (area === 'themes') return `theme-${name} (global aliases)`;
  if (area === 'presets') return `preset-${name}`;
  return rel.join('/');
}

function relPath(file, repoRoot) {
  return path.relative(repoRoot, realpath(file)).split(path.sep).join('/');
}

/* ------------------------------------------------------------------ */
/* Token definitions                                                  */
/* ------------------------------------------------------------------ */

function readDefinitions(customPropertiesFile) {
  const text = stripComments(fs.readFileSync(customPropertiesFile, 'utf8'));
  const tokens = new Set();
  const declaration = /(--cm-[A-Za-z0-9-]+)\s*:/g;
  let m;
  while ((m = declaration.exec(text))) tokens.add(m[1]);
  return tokens;
}

/* ------------------------------------------------------------------ */
/* SCSS map parsing (theme variables files)                           */
/* ------------------------------------------------------------------ */

// Split on `sep` at paren depth 0, ignoring quoted strings.
function splitTopLevel(text, sep) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth += 1;
    else if (c === ')') depth -= 1;
    else if (c === sep && depth === 0) {
      parts.push({ text: text.slice(start, i), offset: start });
      start = i + 1;
    }
  }
  parts.push({ text: text.slice(start), offset: start });
  return parts;
}

function matchingParen(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    else if (text[i] === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

// Returns leaves `{ path: [...keys], value, offset }` of a map body.
function parseMapBody(body, baseOffset, parentPath = []) {
  const leaves = [];
  splitTopLevel(body, ',').forEach((part) => {
    const colon = splitTopLevel(part.text, ':');
    if (colon.length < 2) return;
    const key = colon[0].text.trim().replace(/^['"]|['"]$/g, '');
    const rawValue = part.text.slice(colon[0].text.length + 1);
    const value = rawValue.trim();
    const offset = baseOffset + part.offset + colon[0].text.length + 1;
    const keyPath = [...parentPath, key];
    const isNestedMap =
      value.startsWith('(') &&
      matchingParen(value, 0) === value.length - 1 &&
      splitTopLevel(value.slice(1, -1), ':').length > 1;
    if (isNestedMap) {
      const innerOffset = offset + rawValue.indexOf('(') + 1;
      leaves.push(...parseMapBody(value.slice(1, -1), innerOffset, keyPath));
    } else {
      leaves.push({ path: keyPath, value, offset });
    }
  });
  return leaves;
}

/** `{ mapName: { file, leaves: [{ path, tokens, line }] } }` */
function readVariableMaps(variablesDir) {
  const maps = {};
  listScssFiles(variablesDir).forEach((file) => {
    const text = stripComments(fs.readFileSync(file, 'utf8'));
    const start = /^\$([A-Za-z0-9-]+)\s*:\s*\(/gm;
    let m;
    while ((m = start.exec(text))) {
      const open = m.index + m[0].length - 1;
      const close = matchingParen(text, open);
      const leaves = parseMapBody(text.slice(open + 1, close), open + 1)
        .map((leaf) => ({
          path: leaf.path,
          tokens: leaf.value.match(TOKEN_NAME) || [],
          line: lineOf(text, leaf.offset),
        }))
        .filter((leaf) => leaf.tokens.length > 0);
      maps[m[1]] = { file, leaves };
    }
  });
  return maps;
}

/* ------------------------------------------------------------------ */
/* Preset parsing: which variables map goes to which package          */
/* ------------------------------------------------------------------ */

function resolveModuleDir(url, entryFile, loadPaths) {
  if (url.startsWith('@')) {
    const [scope, name] = url.split('/');
    const base = loadPaths
      .map((p) => path.join(p, scope, name))
      .find((p) => fs.existsSync(p));
    return base ? realpath(base) : null;
  }
  return realpath(path.resolve(path.dirname(entryFile), path.dirname(url)));
}

/** `[{ mapName, packageDir, entry }]` from `@use '...' with ($x: var.$x)` */
function readMapConsumers(entryFiles, loadPaths) {
  const consumers = [];
  entryFiles.forEach((entry) => {
    const text = stripComments(fs.readFileSync(entry, 'utf8'));
    const use = /@use\s+['"]([^'"]+)['"]\s+with\s*\(/g;
    let m;
    while ((m = use.exec(text))) {
      const open = m.index + m[0].length - 1;
      const config = text.slice(open + 1, matchingParen(text, open));
      const packageDir = resolveModuleDir(m[1], entry, loadPaths);
      const pass = /\$[A-Za-z0-9-]+\s*:\s*var\.\$([A-Za-z0-9-]+)/g;
      let p;
      while ((p = pass.exec(config))) {
        consumers.push({ mapName: p[1], packageDir, entry });
      }
    }
  });
  return consumers;
}

/* ------------------------------------------------------------------ */
/* Analysis 1: source scan                                            */
/* ------------------------------------------------------------------ */

function addUse(usage, token, pkg, evidence, reason = null) {
  if (!usage[token]) usage[token] = {};
  if (!usage[token][pkg]) usage[token][pkg] = [];
  const list = usage[token][pkg];
  if (!list.some((u) => u.evidence === evidence)) {
    list.push({ evidence, reason });
  }
}

/**
 * For each character offset, whether it sits inside an `@if` / `@else`
 * block. Such code may not be emitted for EC (e.g. `map.has-key` branches
 * that only EU theme maps satisfy).
 */
function conditionalMask(text) {
  const mask = new Uint8Array(text.length);
  const stack = [];
  let headerStart = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === '{') {
      const header = text.slice(headerStart, i).trim();
      const parent = stack.length > 0 && stack[stack.length - 1];
      stack.push(parent || /^@(if|else)\b/.test(header));
      headerStart = i + 1;
    } else if (c === '}') {
      stack.pop();
      headerStart = i + 1;
    } else if (c === ';') headerStart = i + 1;
    if (stack.length > 0 && stack[stack.length - 1]) mask[i] = 1;
  }
  return mask;
}

/**
 * All `map.get($mapName, ...)` calls in a package, as key patterns: a literal
 * key, or null for a dynamic one (`#{$variant}`, `$key`).
 */
function mapGetPatterns(mapName, packageFiles) {
  const patterns = [];
  const call = new RegExp(`map\\.get\\(\\s*\\$${mapName}\\s*,`, 'g');
  packageFiles.forEach(({ text, mask }) => {
    let m;
    while ((m = call.exec(text))) {
      const open = text.indexOf('(', m.index);
      const args = splitTopLevel(
        text.slice(open + 1, matchingParen(text, open)),
        ',',
      )
        .slice(1)
        .map((arg) => arg.text.trim());
      patterns.push({
        keys: args.map((arg) =>
          /^\$|#\{/.test(arg) ? null : arg.replace(/^['"]|['"]$/g, ''),
        ),
        conditional: mask[m.index] === 1,
      });
    }
  });
  return patterns;
}

/**
 * How a map leaf is read: null (never), or `{ reason }` where reason is null
 * for a plain literal read, '@if' or 'dynamic key' when it may not be.
 * A read of a parent key (map.get($x, 'font')) counts for its children.
 */
function leafRead(leafPath, patterns) {
  const matches = patterns.filter(
    ({ keys }) =>
      keys.length <= leafPath.length &&
      keys.every((key, i) => key === null || key === leafPath[i]),
  );
  if (matches.length === 0) return null;
  if (matches.some((p) => !p.conditional && !p.keys.includes(null))) {
    return { reason: null };
  }
  return {
    reason: matches.some((p) => p.keys.includes(null)) ? 'dynamic key' : '@if',
  };
}

function sourceScan(config) {
  const { repoRoot, scanDirs, extraFiles, variablesDir, entries, loadPaths } =
    config;
  const usage = {};
  const referenced = []; // every var(--cm-x) seen, defined or not
  const unreadKeys = [];

  // Direct var(--cm-x) in SCSS files.
  const files = [
    ...scanDirs.flatMap((d) => listScssFiles(d)),
    ...extraFiles,
  ].filter((f) => !f.startsWith(variablesDir));
  files.forEach((file) => {
    const text = stripComments(fs.readFileSync(file, 'utf8'));
    const lines = text.split('\n');
    const mask = conditionalMask(text);
    const isCustomProperties = file === config.customPropertiesFile;
    let m;
    VAR_TOKEN.lastIndex = 0;
    while ((m = VAR_TOKEN.exec(text))) {
      const line = lineOf(text, m.index);
      // In _custom-properties, --cm-* lines are definitions; other
      // declarations (--ecl-link-color: var(--cm-x)) are global aliases.
      const isDefinition =
        isCustomProperties && lines[line - 1].trim().startsWith('--cm-');
      if (!isDefinition) {
        const evidence = `${relPath(file, repoRoot)}:${line}`;
        referenced.push({ token: m[1], evidence });
        addUse(
          usage,
          m[1],
          packageOf(file, repoRoot),
          evidence,
          mask[m.index] ? '@if' : null,
        );
      }
    }
  });

  // Theme variables map keys that a package receives and reads.
  const maps = readVariableMaps(variablesDir);
  const consumers = readMapConsumers(entries, loadPaths);
  const packageCache = {};
  const packageFiles = (dir) => {
    if (!packageCache[dir]) {
      packageCache[dir] = listScssFiles(dir).map((f) => {
        const text = stripComments(fs.readFileSync(f, 'utf8'));
        return { text, mask: conditionalMask(text) };
      });
    }
    return packageCache[dir];
  };

  Object.entries(maps).forEach(([mapName, { file, leaves }]) => {
    const dirs = [
      ...new Set(
        consumers
          .filter((c) => c.mapName === mapName && c.packageDir)
          .map((c) => c.packageDir),
      ),
    ];
    leaves.forEach((leaf) => {
      const where = `${relPath(file, repoRoot)}:${leaf.line}`;
      const key = leaf.path.join('.');
      const reads = dirs
        .map((dir) => ({
          dir,
          read: leafRead(leaf.path, mapGetPatterns(mapName, packageFiles(dir))),
        }))
        .filter((r) => r.read);
      leaf.tokens.forEach((token) => {
        referenced.push({ token, evidence: where });
        if (reads.length === 0) {
          unreadKeys.push({ map: mapName, key, token, where });
        }
        reads.forEach(({ dir, read }) => {
          addUse(
            usage,
            token,
            packageOf(dir, repoRoot),
            `$${mapName}.${key} (${where})`,
            read.reason,
          );
        });
      });
    });
  });

  return { usage, referenced, unreadKeys };
}

/* ------------------------------------------------------------------ */
/* Analysis 2: compiled CSS + source maps                             */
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
  const sources = result.sourceMap.sources.map((s) =>
    s.startsWith('file:') ? realpath(fileURLToPath(s)) : s,
  );
  return {
    css: result.css,
    lines: decodeMappings(result.sourceMap.mappings),
    sources,
  };
}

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

// `{ token: { pkg: [file:line] } }` for every var(--cm-x) in compiled CSS.
function compiledScan(sass, config, entries) {
  const { repoRoot } = config;
  const usage = {};
  const referenced = [];
  const unmapped = [];
  entries.forEach((entry) => {
    const compiled = compileWithMap(sass, entry, config.loadPaths);
    // Sass keeps /* */ comments in its output; blank them, keeping positions.
    const css = compiled.css.replace(/\/\*[\s\S]*?\*\//g, (c) =>
      c.replace(/[^\n]/g, ' '),
    );
    css.split('\n').forEach((lineText, cssLine) => {
      let m;
      VAR_TOKEN.lastIndex = 0;
      while ((m = VAR_TOKEN.exec(lineText))) {
        const loc = locate(compiled, cssLine, m.index);
        if (!loc) {
          unmapped.push({ token: m[1], entry: relPath(entry, repoRoot) });
          continue;
        }
        // Token definitions (--cm-x: var(--cm-y)) are not usages.
        if (/^\s*--cm-/.test(lineText)) continue;
        const evidence = `${relPath(loc.file, repoRoot)}:${loc.line}`;
        referenced.push({ token: m[1], evidence });
        addUse(usage, m[1], packageOf(loc.file, repoRoot), evidence);
      }
    });
  });
  return { usage, referenced, unmapped };
}

/* ------------------------------------------------------------------ */
/* Comparison and overall run                                         */
/* ------------------------------------------------------------------ */

function withoutUtilities(usage) {
  const out = {};
  Object.entries(usage).forEach(([token, pkgs]) => {
    Object.entries(pkgs).forEach(([pkg, uses]) => {
      if (pkg.startsWith('utility-')) return;
      if (!out[token]) out[token] = {};
      out[token][pkg] = uses;
    });
  });
  return out;
}

/**
 * Compares (token, package) pairs of both analyses. A pair found only in the
 * sources is acceptable when every piece of evidence for it is conditional
 * ('@if') or reached through a dynamic key: it may legitimately not be
 * emitted for EC. Anything else is a disagreement.
 */
function compare(sourceUsage, compiledUsage) {
  const result = {
    agreed: 0,
    notEmitted: [],
    onlyInSource: [],
    onlyInCompiled: [],
  };
  Object.entries(sourceUsage).forEach(([token, pkgs]) => {
    Object.entries(pkgs).forEach(([pkg, uses]) => {
      if (compiledUsage[token] && compiledUsage[token][pkg]) {
        result.agreed += 1;
      } else if (uses.every((u) => u.reason)) {
        result.notEmitted.push({ token, pkg, uses });
      } else {
        result.onlyInSource.push({ token, pkg, uses });
      }
    });
  });
  Object.entries(compiledUsage).forEach(([token, pkgs]) => {
    Object.entries(pkgs).forEach(([pkg, uses]) => {
      if (!sourceUsage[token] || !sourceUsage[token][pkg]) {
        result.onlyInCompiled.push({ token, pkg, uses });
      }
    });
  });
  return result;
}

function defaultConfig(repoRoot) {
  const presetDir = path.join(repoRoot, 'src/presets/ec');
  const themeDir = path.join(repoRoot, 'src/themes/ec');
  return {
    repoRoot,
    customPropertiesFile: path.join(themeDir, '_custom-properties.scss'),
    variablesDir: path.join(themeDir, 'variables'),
    scanDirs: ['components', 'layout', 'mixins'].map((d) =>
      path.join(repoRoot, 'src', d),
    ),
    extraFiles: [
      path.join(themeDir, '_custom-properties.scss'),
      ...listScssFiles(path.join(presetDir, 'src')),
    ],
    // Component CSS, compared against the sources.
    entries: ['ec.scss', 'ec-print.scss'].map((f) =>
      path.join(presetDir, 'src', f),
    ),
    // Utility classes, compiled only (their token names are built by Sass).
    utilityEntries: [path.join(presetDir, 'src/ec-utilities.scss')],
    loadPaths: [path.join(presetDir, 'node_modules')],
  };
}

function analyse(config) {
  const sass = loadSass(config.repoRoot);
  const defined = readDefinitions(config.customPropertiesFile);
  const source = sourceScan(config);
  const compiled = compiledScan(sass, config, config.entries);
  const utilities = compiledScan(sass, config, config.utilityEntries || []);

  // Utility classes build token names dynamically (var(--cm-#{$key})), which
  // only the compiler can resolve: they are reported apart, not compared.
  const utilityTokens = new Set(Object.keys(utilities.usage));
  Object.entries(compiled.usage).forEach(([token, pkgs]) => {
    if (Object.keys(pkgs).some((pkg) => pkg.startsWith('utility-'))) {
      utilityTokens.add(token);
    }
  });
  const sourceUsage = withoutUtilities(source.usage);
  const usage = withoutUtilities(compiled.usage);

  const problems = [];

  [...defined]
    .filter((t) => !tokenCategory(t))
    .forEach((t) =>
      problems.push(`Token ${t} has no category (border/surface/on-surface).`),
    );

  // A bug in the components, not in the analysis: reported, not blocking.
  const undefinedTokens = {};
  source.referenced
    .filter(({ token }) => !defined.has(token))
    .forEach(({ token, evidence }) => {
      if (!undefinedTokens[token]) undefinedTokens[token] = [];
      if (!undefinedTokens[token].includes(evidence)) {
        undefinedTokens[token].push(evidence);
      }
    });

  [...compiled.unmapped, ...utilities.unmapped].forEach(({ token, entry }) =>
    problems.push(`No source map location for ${token} in ${entry}.`),
  );

  const diff = compare(sourceUsage, usage);
  diff.onlyInSource.forEach(({ token, pkg, uses }) =>
    problems.push(
      `Source scan finds ${token} in ${pkg} (${uses
        .map((u) => u.evidence)
        .join(', ')}) but the compiled CSS does not.`,
    ),
  );
  diff.onlyInCompiled.forEach(({ token, pkg, uses }) =>
    problems.push(
      `Compiled CSS has ${token} from ${pkg} (${uses
        .map((u) => u.evidence)
        .join(', ')}) but the source scan does not.`,
    ),
  );

  return {
    defined: [...defined].sort(),
    usage, // compiled CSS: what actually ships
    sourceUsage,
    notEmitted: diff.notEmitted,
    unreadKeys: source.unreadKeys,
    utilityTokens: [...utilityTokens].sort(),
    undefinedTokens,
    agreed: diff.agreed,
    problems,
  };
}

module.exports = {
  CATEGORIES,
  tokenCategory,
  stripComments,
  conditionalMask,
  parseMapBody,
  leafRead,
  decodeMappings,
  compare,
  defaultConfig,
  analyse,
};
