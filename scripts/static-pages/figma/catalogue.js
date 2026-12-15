#!/usr/bin/env node
/**
 * Prints a compact catalogue of the ECL components for matching a design: what
 * each one is (first sentence of its usage doc) and its display options
 * (enumerated and boolean top-level parameters from its README). Generated from
 * the repo each time, so it follows the components without maintenance.
 *
 * Usage: node scripts/static-pages/figma/catalogue.js [ec|eu] [filter]
 *   filter: only components whose entry matches it (case-insensitive regex).
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '../../..');
const [system = 'ec', filter] = process.argv.slice(2);
const pattern = filter ? new RegExp(filter, 'i') : null;

const findUsage = (name) => {
  const root = path.join(REPO, 'src/website/src/pages', system, 'components');
  const stack = [root];
  while (stack.length) {
    const dir = stack.pop();
    if (!fs.existsSync(dir)) {
      continue;
    }
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) {
        continue;
      }
      const full = path.join(dir, entry.name);
      const usage = path.join(full, 'docs/usage.md');
      if (entry.name === name && fs.existsSync(usage)) {
        return usage;
      }
      stack.push(full);
    }
  }
  return null;
};

// First sentence of the usage doc, after the front matter.
const summary = (usage) => {
  if (!usage) {
    return '';
  }
  const body = fs
    .readFileSync(usage, 'utf8')
    .replace(/^---[\s\S]*?---/, '')
    .split('\n')
    .find((line) => /^[A-Z]/.test(line.trim()));
  return body ? body.trim().split(/(?<=\.)\s/)[0] : '';
};

// Top-level parameters with choices or on/off switches.
const options = (readme) =>
  fs
    .readFileSync(readme, 'utf8')
    .split('\n')
    .filter((line) => /^- \*\*/.test(line))
    .filter((line) => /can be|\(bool(ean)?\)/i.test(line))
    .map((line) => {
      const name = line.match(/\*\*"?([\w-]+)"?\*\*/)[1];
      const values = line.match(/can be:?\s*(.*)$/i);
      return values ? `${name}: ${values[1].replace(/\.$/, '')}` : name;
    })
    .filter((o) => !/^(extra_|color_mode|sr_|id$)/.test(o));

const dir = path.join(REPO, 'src/components');
fs.readdirSync(dir)
  .filter((name) => fs.existsSync(path.join(dir, name, 'README.md')))
  .forEach((name) => {
    const usage = findUsage(name);
    if (!usage) {
      return; // not in this system's documentation
    }
    const readmes = fs
      .readdirSync(path.join(dir, name))
      .filter((f) => /^README.*\.md$/.test(f));
    const opts = readmes.flatMap((f) => options(path.join(dir, name, f)));
    const entry = [
      `## ${name}`,
      summary(usage),
      opts.length ? `Options: ${opts.join(' | ')}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    if (!pattern || pattern.test(entry)) {
      console.log(`${entry}\n`);
    }
  });
