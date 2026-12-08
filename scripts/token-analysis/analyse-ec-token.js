#!/usr/bin/env node
/**
 * ECL Design System: EC `--cm-` token usage report.
 *
 * Usage:
 *   node scripts/token-analysis/analyse-ec-token.js [repoRoot] [--out <file>] [--force]
 *
 * The report is only written when the source scan and the compiled CSS agree
 * and every token is defined and categorised (see token-usage.js). Otherwise
 * the problems are printed and the script exits with code 1; --force writes
 * the report anyway, with the problems listed at the top.
 */

const fs = require('fs');
const path = require('path');
const {
  CATEGORIES,
  tokenCategory,
  defaultConfig,
  analyse,
} = require('./token-usage');

const today = () => new Date().toISOString().slice(0, 10);
const short = (token) => token.replace(/^--cm-/, '');
const sum = (list) => list.reduce((a, b) => a + b, 0);

function stats(result) {
  const used = result.defined.filter((t) => result.usage[t]);
  const packages = new Set();
  used.forEach((t) =>
    Object.keys(result.usage[t]).forEach((p) => packages.add(p)),
  );
  return {
    used,
    unused: result.defined.filter((t) => !result.usage[t]),
    packages,
  };
}

const packagesOf = (result, token) =>
  Object.keys(result.usage[token] || {}).sort();
const locationsOf = (result, token) =>
  sum(Object.values(result.usage[token] || {}).map((uses) => uses.length));

function matrix(result, tokens, title) {
  const packages = [
    ...new Set(tokens.flatMap((t) => packagesOf(result, t))),
  ].sort();
  let out = `### ${title}\n\n`;
  if (packages.length === 0) {
    return `${out}No usage found for these tokens.\n\n`;
  }
  out += `| Package | ${tokens.map((t) => `\`${short(t)}\``).join(' | ')} |\n`;
  out += `|---------|${tokens.map(() => ':---:|').join('')}\n`;
  packages.forEach((pkg) => {
    const cells = tokens.map((t) =>
      result.usage[t] && result.usage[t][pkg] ? '✅' : '-',
    );
    out += `| ${pkg} | ${cells.join(' | ')} |\n`;
  });
  out += `| **PACKAGES** | ${tokens
    .map((t) => `**${packagesOf(result, t).length}**`)
    .join(' | ')} |\n\n`;
  return out;
}

// Source locations without line numbers, which go stale quickly.
const files = (list) => [
  ...new Set(list.map((e) => `\`${e.replace(/:\d+(\)?)$/, '$1')}\``)),
];

function buildReport(result, { force } = {}) {
  const { used, unused, packages } = stats(result);
  const rate = ((used.length / result.defined.length) * 100).toFixed(1);
  const byCategory = Object.fromEntries(
    CATEGORIES.map((c) => [
      c,
      result.defined.filter((t) => tokenCategory(t) === c),
    ]),
  );
  const utility = new Set(result.utilityTokens);
  const singlePackage = used.filter((t) => packagesOf(result, t).length === 1);
  const mostUsed = [...used]
    .sort((a, b) => packagesOf(result, b).length - packagesOf(result, a).length)
    .slice(0, 5);
  const dependency = [...packages]
    .map((pkg) => [pkg, used.filter((t) => result.usage[t][pkg]).length])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  let r = '# ECL Design System: CM- Token Usage Analysis\n\n';
  r += `**Analysis Date:** ${today()}  \n`;
  r +=
    '**Scope:** `--cm-` tokens defined in `src/themes/ec/_custom-properties.scss`, as used by the EC preset (`ec.scss`, `ec-print.scss`)\n\n';

  if (result.problems.length) {
    r +=
      '> [!WARNING]\n> **This report failed verification and may be wrong.** It was generated with `--force`. Problems:\n>\n';
    result.problems.forEach((p) => {
      r += `> - ${p}\n`;
    });
    r += '\n';
  }

  r += `## How to read this report

A token is **used by a package** when the compiled EC CSS contains \`var(--cm-…)\` for it, in a rule written in that package's SCSS (directly, or through a theme variable the package reads). Values defined in a theme map but never read are not counted.

Verification: an independent scan of the SCSS sources found the same ${result.agreed} package/token pairs as the compiled CSS${
    force && result.problems.length ? ' (with the problems listed above)' : ''
  }.

## Executive Summary

- **Tokens defined:** ${result.defined.length}
- **Used by components:** ${used.length} (${rate}%)
- **Not used by components:** ${unused.length}, of which ${
    unused.filter((t) => utility.has(t)).length
  } are still available to sites as utility classes
- **Packages using tokens:** ${packages.size}

## Token Categories Overview

| Category | Defined | Used | Not used | Utilisation |
|----------|:-------:|:----:|:--------:|:-----------:|
`;
  CATEGORIES.forEach((c) => {
    const tokens = byCategory[c];
    const u = tokens.filter((t) => result.usage[t]).length;
    r += `| ${c} | ${tokens.length} | ${u} | ${tokens.length - u} | ${
      tokens.length ? Math.round((u / tokens.length) * 100) : 0
    }% |\n`;
  });

  r += '\n---\n\n## Token Usage Tables\n\n';
  CATEGORIES.forEach((c) => {
    r += matrix(
      result,
      byCategory[c],
      `${c.toUpperCase()} TOKENS (${byCategory[c].length} total)`,
    );
  });

  r += `---

## Cleanup Recommendations

### Tokens not used by components (${unused.length})

Tokens marked *utility class* are exposed to sites as \`ecl-u-*\` classes: removing them is a breaking change.

`;
  CATEGORIES.forEach((c) => {
    const list = unused.filter((t) => tokenCategory(t) === c);
    if (!list.length) return;
    r += `**${c} (${list.length}):**\n`;
    list.forEach((t) => {
      r += `- \`${t}\`${utility.has(t) ? ' (utility class)' : ''}\n`;
    });
    r += '\n';
  });

  r += `### Tokens used by a single package (${singlePackage.length})

Candidates for consolidation with a more common token:

`;
  CATEGORIES.forEach((c) => {
    const list = singlePackage.filter((t) => tokenCategory(t) === c);
    if (!list.length) return;
    r += `**${c} (${list.length}):**\n`;
    list.forEach((t) => {
      r += `- \`${t}\` (${packagesOf(result, t)[0]})\n`;
    });
    r += '\n';
  });

  r += '### Most widely used tokens\n\n';
  mostUsed.forEach((t, i) => {
    r += `${i + 1}. \`${t}\` (${packagesOf(result, t).length} packages, ${locationsOf(result, t)} declarations)\n`;
  });
  r += '\n### Packages with the most tokens\n\n';
  dependency.forEach(([pkg, n], i) => {
    r += `${i + 1}. **${pkg}** (${n} tokens)\n`;
  });

  r += `
---

## Developer Notes

### Tokens used but never defined (${Object.keys(result.undefinedTokens).length})

These references resolve to nothing at runtime: the declaration has no effect.

| Token | Used in |
|-------|---------|
${Object.entries(result.undefinedTokens)
  .map(([t, where]) => `| \`${t}\` | ${files(where).join('<br>')} |`)
  .join('\n')}

### Theme variables never read (${result.unreadKeys.length})

These keys hold a token in \`src/themes/ec/variables/\` but no package reads them, so the token is not counted as used there.

| Map key | Token |
|---------|-------|
${result.unreadKeys
  .map((k) => `| \`$${k.map}.${k.key}\` | \`${k.token}\` |`)
  .join('\n')}

### Written in the sources but not emitted for EC (${result.notEmitted.length})

Inside an \`@if\` (usually \`map.has-key\` for an EU-only key) or reached through a dynamic map key that EC never uses.

| Token | Package | Reason | Source |
|-------|---------|--------|--------|
${result.notEmitted
  .map(
    (n) =>
      `| \`${n.token}\` | ${n.pkg} | ${[
        ...new Set(n.uses.map((u) => u.reason)),
      ].join(', ')} | ${files(n.uses.map((u) => u.evidence)).join('<br>')} |`,
  )
  .join('\n')}

---

**Generated by:** \`node scripts/token-analysis/analyse-ec-token.js\`
`;
  return r;
}

function parseArgs(argv) {
  const args = { repoRoot: null, out: null, force: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--out') {
      args.out = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--force') args.force = true;
    else args.repoRoot = argv[i];
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const repoRoot = path.resolve(args.repoRoot || path.join(__dirname, '../..'));

  console.log('ECL CM- Token Usage Analysis');
  const result = analyse(defaultConfig(repoRoot));

  const undefinedTokens = Object.entries(result.undefinedTokens);
  if (undefinedTokens.length) {
    console.warn(
      `\nWarning: ${undefinedTokens.length} token(s) used but never defined:`,
    );
    undefinedTokens.forEach(([t, where]) =>
      console.warn(`  - ${t} (${where.join(', ')})`),
    );
  }

  if (result.problems.length) {
    console.error(`\n${result.problems.length} problem(s) found:\n`);
    result.problems.forEach((p) => console.error(`  - ${p}`));
    if (!args.force) {
      console.error(
        '\nNo report written: fix the problems above, or fix the script if it is wrong.\nUse --force to write the report anyway, with these problems listed at the top.',
      );
      process.exit(1);
    }
  }

  const outFile = path.resolve(
    args.out || path.join(__dirname, 'reports', `token-usage-${today()}.md`),
  );
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  // Format like the rest of the repo, so the report passes pretty-check.
  const prettier = require('prettier');
  const options = await prettier.resolveConfig(outFile);
  const report = await prettier.format(buildReport(result, args), {
    ...options,
    parser: 'markdown',
  });
  fs.writeFileSync(outFile, report);

  const { used, unused } = stats(result);
  console.log(`
   Tokens defined: ${result.defined.length}
   Used by components: ${used.length}
   Not used by components: ${unused.length}
   Verified pairs: ${result.agreed}

Report saved to: ${outFile}`);
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

module.exports = { buildReport };
