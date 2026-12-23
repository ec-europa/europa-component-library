#!/usr/bin/env node
/**
 * For every {name}.schema.json under src/components:
 * - generates the documentation comment of {name}.html.twig
 * - generates the README.md section between the generated markers
 * - checks the template's `_x = x|default(...)` values against the schema
 *
 * Usage: node scripts/component-schema/generate.js [--check] [component|file...]
 * --check: write nothing, exit 1 on any problem.
 */
const fs = require('fs');
const path = require('path');

const COMPONENTS = path.resolve(__dirname, '../../src/components');
const START = '<!-- generated:parameters:start -->';
const END = '<!-- generated:parameters:end -->';

// JS value -> Twig literal, eg. [{ name: 'plus' }].
const twigLiteral = (value) => {
  if (typeof value === 'string') return `'${value}'`;
  if (Array.isArray(value)) return `[${value.map(twigLiteral).join(', ')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value);
    return entries.length
      ? `{ ${entries.map(([k, v]) => `${k}: ${twigLiteral(v)}`).join(', ')} }`
      : '{}';
  }
  return String(value);
};

// Component refs keep a name (`@ecl/icon`, or `icon of @ecl/icon` for one of
// its parameters); local and shared definitions are inlined.
const resolve = (node, schemaFile) => {
  if (!node.$ref) return node;
  const { $ref, ...local } = node;
  const [file, pointer] = $ref.split('#');
  if (file && !file.includes('component-schema/')) {
    const name = `@ecl/${path.basename(file, '.schema.json')}`;
    const param = pointer && pointer.split('/').pop();
    return { ...local, component: param ? `${param} of ${name}` : name };
  }
  // An empty file part (`#/$defs/x`) points to the schema itself.
  const target = JSON.parse(
    fs.readFileSync(
      file ? path.resolve(path.dirname(schemaFile), file) : schemaFile,
      'utf8',
    ),
  );
  const def = pointer
    .split('/')
    .filter(Boolean)
    .reduce((n, k) => n[k], target);
  return { ...def, ...local };
};

const typeLabel = (raw, schemaFile) => {
  const node = resolve(raw, schemaFile);
  if (node.component) return node.component;
  if (node.oneOf) {
    return node.oneOf.map((n) => typeLabel(n, schemaFile)).join(' OR ');
  }
  if (node.enum) return typeof node.enum[0];
  if (node.type === 'array' && node.items && !node.items.properties) {
    return `array of ${typeLabel(node.items, schemaFile)}`;
  }
  return node.type;
};

const renderProps = (properties, required, schemaFile, indent = '') =>
  Object.entries(properties).flatMap(([name, raw]) => {
    const node = resolve(raw, schemaFile);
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

    const children = node.properties ? node : node.items;
    return [
      `${indent}- "${name}" (${typeLabel(raw, schemaFile)})${presence}${text ? `: ${text}` : ''}`,
      ...(children && children.properties
        ? renderProps(
            children.properties,
            children.required || [],
            schemaFile,
            `${indent}  `,
          )
        : []),
    ];
  });

// Same content for the Twig comment and the README; only headings differ.
const render = (schema, schemaFile, heading) => {
  const lines = [
    heading('Parameters'),
    '',
    ...renderProps(schema.properties, schema.required || [], schemaFile),
  ];
  const blocks = Object.entries(schema['x-blocks'] || {});
  if (blocks.length) {
    lines.push('', heading('Blocks'), '');
    blocks.forEach(([name, { description }]) =>
      lines.push(`- "${name}"${description ? `: ${description}` : ''}`),
    );
  }
  return lines;
};

const twigComment = (schema, schemaFile) =>
  [
    '{#',
    ...[
      schema.title,
      schema.description,
      '',
      `Generated from ${path.basename(schemaFile)}, do not edit by hand.`,
      '',
      ...render(schema, schemaFile, (title) => `${title}:`),
    ].map((line) => (line ? `  ${line}` : '')),
    '#}',
  ].join('\n');

const readmeSection = (schema, schemaFile) =>
  [
    START,
    `<!-- Generated from ${path.basename(schemaFile)}, do not edit by hand. -->`,
    '',
    ...render(schema, schemaFile, (title) => `### ${title}`),
    '',
    END,
  ].join('\n');

// First comment containing "Parameters:" / content between the markers.
const TWIG_SECTION = /\{#(?:(?!#\})[\s\S])*?Parameters:[\s\S]*?#\}/;
const README_SECTION = new RegExp(`${START}[\\s\\S]*?${END}`);

// Only simple literals are compared; expressions are skipped.
const DEFAULT_SET =
  /\{%-?\s*set\s+_(\w+)\s*=\s*\1\|default\(([\s\S]*?)\)\s*-?%\}/g;
const LITERAL = /^('[^']*'|"[^"]*"|true|false|-?\d+(\.\d+)?|\[\s*\]|\{\s*\})$/;

const checkDefaults = (schema, schemaFile, twig) =>
  [...twig.matchAll(DEFAULT_SET)].flatMap(([, name, source]) => {
    if (!schema.properties[name]) {
      return [`"${name}" is used in the template but not documented`];
    }
    const code = source.trim();
    if (!LITERAL.test(code)) return [];
    const node = resolve(schema.properties[name], schemaFile);
    if (!('default' in node)) {
      return [`"${name}" has no default in the schema, template uses ${code}`];
    }
    const normalized = code.replace(/"/g, "'").replace(/\s/g, '');
    return twigLiteral(node.default) === normalized
      ? []
      : [
          `"${name}" default is ${twigLiteral(node.default)} in the schema, ${code} in the template`,
        ];
  });

// Component folder of a file path, or the argument itself for a name.
const componentOf = (arg) =>
  arg.includes('/')
    ? path.relative(COMPONENTS, path.resolve(arg)).split(path.sep)[0]
    : arg;

const run = () => {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const only = args.filter((arg) => !arg.startsWith('--')).map(componentOf);
  const rel = (file) => path.relative(process.cwd(), file);
  const errors = [];

  const schemas = fs
    .readdirSync(COMPONENTS, { recursive: true })
    .filter(
      (file) => file.endsWith('.schema.json') && !file.includes('node_modules'),
    )
    .map((file) => path.join(COMPONENTS, file))
    .filter((file) => !only.length || only.includes(componentOf(file)));

  schemas.forEach((schemaFile) => {
    const dir = path.dirname(schemaFile);
    const name = path.basename(schemaFile, '.schema.json');
    const schema = JSON.parse(fs.readFileSync(schemaFile, 'utf8'));
    const twigFile = path.join(dir, `${name}.html.twig`);
    const readmeFile = path.join(dir, 'README.md');

    const targets = [[twigFile, TWIG_SECTION, twigComment(schema, schemaFile)]];
    if (name === path.basename(dir)) {
      targets.push([
        readmeFile,
        README_SECTION,
        readmeSection(schema, schemaFile),
      ]);
    }

    targets.forEach(([file, pattern, content]) => {
      const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      if (!pattern.test(current)) {
        errors.push(`${rel(file)}: missing file or section to generate`);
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
