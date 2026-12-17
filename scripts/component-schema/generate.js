#!/usr/bin/env node
/**
 * For every {name}.schema.json found under src/components:
 * - generates the documentation comment of {name}.html.twig
 * - generates the Parameters section of the component README.md
 *   (only for the main template, named after its folder)
 * - checks the template's `_x = x|default(...)` values against the schema
 *
 * Usage:
 *   node scripts/component-schema/generate.js [--check] [component|file...]
 *
 * Files (eg. from lint-staged) select the component they belong to.
 *
 * --check: write nothing, exit 1 if a file is out of date.
 */
const fs = require('fs');
const path = require('path');

const COMPONENTS = path.resolve(__dirname, '../../src/components');
const INDENT = '    ';

const twigLiteral = (value) => {
  if (typeof value === 'string') return `'${value}'`;
  if (Array.isArray(value)) return value.length ? JSON.stringify(value) : '[]';
  if (value && typeof value === 'object') {
    return Object.keys(value).length ? JSON.stringify(value) : '{}';
  }
  return String(value);
};

// Resolve a $ref relative to the schema file; component refs stay as names.
const resolveRef = (ref, baseFile) => {
  const [file, pointer] = ref.split('#');
  const target = path.resolve(path.dirname(baseFile), file);
  const fallbackTitle = path
    .basename(file, '.schema.json')
    .replace(/(^|-)(\w)/g, (_, sep, c) => (sep ? ' ' : '') + c.toUpperCase());

  if (!pointer) {
    const title = fs.existsSync(target)
      ? JSON.parse(fs.readFileSync(target, 'utf8')).title
      : fallbackTitle;
    return { component: title };
  }

  // Shared definitions (eg. extra_attributes) are inlined.
  const schema = JSON.parse(fs.readFileSync(target, 'utf8'));
  return pointer
    .split('/')
    .filter(Boolean)
    .reduce((node, key) => node[key], schema);
};

const normalize = (node, baseFile) => {
  if (!node.$ref) return node;
  const { $ref, ...local } = node;
  const resolved = resolveRef($ref, baseFile);
  return { ...resolved, ...local };
};

const typeLabel = (raw, baseFile) => {
  const node = normalize(raw, baseFile);
  if (node.component) return `ECL ${node.component}`;
  if (node.oneOf) {
    return node.oneOf.map((n) => typeLabel(n, baseFile)).join(' OR ');
  }
  if (node.enum) return typeof node.enum[0];
  if (node.type === 'array' && node.items) {
    const items = normalize(node.items, baseFile);
    return items.properties
      ? 'array'
      : `array of ${typeLabel(items, baseFile)}`;
  }
  return node.type || 'mixed';
};

// Line formatters: one per output.
const twigLine = (depth, name, details) =>
  `${INDENT.repeat(depth)}- "${name}"${details}`;
const readmeLine = (depth, name, details) =>
  depth === 0
    ? `- **"${name}"**${details}`
    : `${'  '.repeat(depth)}- "${name}"${details}`;

const renderProps = (properties, required, baseFile, depth, line) =>
  Object.entries(properties).flatMap(([name, raw]) => {
    const node = normalize(raw, baseFile);
    let presence = '';
    if ('default' in node) {
      presence = ` (default: ${twigLiteral(node.default)})`;
    } else if (!required.includes(name)) presence = ' (optional)';

    const text = [
      node.description,
      node.enum && `can be ${node.enum.map(twigLiteral).join(', ')}`,
    ]
      .filter(Boolean)
      .join('; ');

    const lines = [
      line(
        depth,
        name,
        ` (${typeLabel(raw, baseFile)})${presence}${text ? `: ${text}` : ''}`,
      ),
    ];

    const children =
      node.properties ||
      (node.type === 'array' && node.items && normalize(node.items, baseFile));
    const childProps = children && (children.properties || children);
    if (childProps && (node.properties || children.properties)) {
      lines.push(
        ...renderProps(
          childProps,
          (node.properties ? node : children).required || [],
          baseFile,
          depth + 1,
          line,
        ),
      );
    }
    return lines;
  });

const renderComment = (schema, schemaFile) => {
  const lines = [
    '{#',
    `  ${schema.title}`,
    `  ${schema.description}`,
    '',
    `  Generated from ${path.basename(schemaFile)}, do not edit by hand.`,
    '',
    '  Parameters:',
    ...renderProps(
      schema.properties,
      schema.required || [],
      schemaFile,
      1,
      twigLine,
    ),
  ];

  const blocks = Object.entries(schema['x-blocks'] || {});
  if (blocks.length) {
    lines.push('', '  Blocks:');
    blocks.forEach(([name, block]) =>
      lines.push(
        twigLine(1, name, block.description ? `: ${block.description}` : ''),
      ),
    );
  }

  lines.push('#}');
  return lines.join('\n');
};

const START = '<!-- generated:parameters:start -->';
const END = '<!-- generated:parameters:end -->';

const renderReadme = (schema, schemaFile) => {
  const lines = [
    START,
    `<!-- Generated from ${path.basename(schemaFile)}, do not edit by hand. -->`,
    '',
    '### Parameters',
    '',
    ...renderProps(
      schema.properties,
      schema.required || [],
      schemaFile,
      0,
      readmeLine,
    ),
  ];

  const blocks = Object.entries(schema['x-blocks'] || {});
  if (blocks.length) {
    lines.push('', '### Blocks', '');
    blocks.forEach(([name, block]) =>
      lines.push(
        readmeLine(0, name, block.description ? `: ${block.description}` : ''),
      ),
    );
  }

  lines.push('', END, '', '');
  return lines.join('\n');
};

// Twig literal -> JS value; undefined for expressions (not compared).
const parseTwigLiteral = (source) => {
  const value = source.trim();
  const string = value.match(/^(['"])((?:(?!\1)[^\\]|\\.)*)\1$/);
  if (string) return string[2].replace(/\\(.)/g, '$1');
  if (value === 'true' || value === 'false') return value === 'true';
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  if (/^\[\s*\]$/.test(value)) return [];
  if (/^\{\s*\}$/.test(value)) return {};
  return undefined;
};

// Compares `{% set _x = x|default(value) %}` with the schema.
const DEFAULT_SET =
  /\{%-?\s*set\s+_(\w+)\s*=\s*\1\|default\(([\s\S]*?)\)\s*-?%\}/g;

const checkDefaults = (schema, schemaFile, twig) =>
  [...twig.matchAll(DEFAULT_SET)].flatMap(([, name, source]) => {
    const raw = schema.properties[name];
    if (!raw) return [`"${name}" is used in the template but not documented`];

    const code = parseTwigLiteral(source);
    if (code === undefined) return [];

    const node = normalize(raw, schemaFile);
    if (!('default' in node)) {
      return [
        `"${name}" has no default in the schema, template uses ${source}`,
      ];
    }
    return JSON.stringify(node.default) === JSON.stringify(code)
      ? []
      : [
          `"${name}" default is ${twigLiteral(node.default)} in the schema, ${source} in the template`,
        ];
  });

// The doc comment is the first comment containing "Parameters:".
const DOC_COMMENT = /\{#(?:(?!#\})[\s\S])*?Parameters:[\s\S]*?#\}/;
// Between markers once generated; the first run replaces the hand-written
// "Parameters" section up to the next heading.
const README_SECTION = new RegExp(
  `${START}[\\s\\S]*?${END}\\s*|#{2,3} Parameters[\\s\\S]*?\\n\\s*(?=#{2,3} )`,
);

const findSchemas = (dir) =>
  fs
    .readdirSync(dir, { recursive: true })
    .filter((file) => file.endsWith('.schema.json'))
    .filter((file) => !file.split(path.sep).includes('node_modules'))
    .map((file) => path.join(dir, file))
    .sort();

// Component folder of a file, or the argument itself for a component name.
const componentOf = (arg) =>
  arg.includes('/')
    ? path.relative(COMPONENTS, path.resolve(arg)).split(path.sep)[0]
    : arg;

const run = () => {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const only = args.filter((arg) => !arg.startsWith('--')).map(componentOf);

  const schemas = findSchemas(COMPONENTS).filter(
    (file) => !only.length || only.includes(componentOf(file)),
  );

  const errors = [];
  const rel = (file) => path.relative(process.cwd(), file);

  schemas.forEach((schemaFile) => {
    const dir = path.dirname(schemaFile);
    const name = path.basename(schemaFile, '.schema.json');
    const schema = JSON.parse(fs.readFileSync(schemaFile, 'utf8'));
    const twigFile = path.join(dir, `${name}.html.twig`);
    const readmeFile = path.join(dir, 'README.md');

    const targets = [
      [twigFile, DOC_COMMENT, renderComment(schema, schemaFile)],
    ];
    if (name === path.basename(dir) && fs.existsSync(readmeFile)) {
      targets.push([
        readmeFile,
        README_SECTION,
        renderReadme(schema, schemaFile),
      ]);
    }

    targets.forEach(([file, pattern, content]) => {
      if (!fs.existsSync(file)) {
        errors.push(`${rel(file)}: file not found`);
        return;
      }
      const current = fs.readFileSync(file, 'utf8');
      if (!pattern.test(current)) {
        errors.push(`${rel(file)}: no section to generate found`);
        return;
      }
      const updated = current.replace(pattern, () => content);
      if (updated === current) return;
      if (check) {
        errors.push(`${rel(file)}: out of date, run pnpm schema:generate`);
      } else fs.writeFileSync(file, updated);
    });

    if (fs.existsSync(twigFile)) {
      checkDefaults(
        schema,
        schemaFile,
        fs.readFileSync(twigFile, 'utf8'),
      ).forEach((message) => errors.push(`${rel(twigFile)}: ${message}`));
    }
  });

  errors.forEach((message) => console.error(message));
  if (errors.length) process.exit(1);
  console.log(`${schemas.length} schema(s) ${check ? 'checked' : 'generated'}`);
};

run();
