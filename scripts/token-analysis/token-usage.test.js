/**
 * Tests for the token usage analysis.
 *
 * The fixture repo (__fixtures__/repo) holds one trap per known way the
 * analysis can go wrong, each described in its _custom-properties.scss.
 * Expected values are written by hand on purpose: do not replace them with
 * snapshots. When a new kind of false result is found, add a trap and an
 * expectation here before fixing it.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  tokenCategory,
  decodeMappings,
  defaultConfig,
  analyse,
} from './token-usage';
import { buildReport } from './analyse-ec-token';

const FIXTURE = path.join(__dirname, '__fixtures__/repo');
const run = (root = FIXTURE) => analyse(defaultConfig(root));

describe('fixture repo', () => {
  const result = run();

  it('reports no problems', () => {
    expect(result.problems).toEqual([]);
    expect(result.undefinedTokens).toEqual({});
  });

  // Covers: prefixes of longer tokens, comments, unread theme keys, @if
  // branches not taken, utility classes and global aliases.
  it('finds exactly the tokens each package uses', () => {
    const usage = Object.fromEntries(
      Object.entries(result.usage).map(([token, pkgs]) => [
        token,
        Object.keys(pkgs),
      ]),
    );
    expect(usage).toEqual({
      '--cm-border': ['summary'],
      '--cm-on-surface-1-summary': ['summary'],
      '--cm-surface-alias': ['theme-ec (global aliases)'],
      '--cm-surface-lowest-1-summary': ['summary'],
    });
  });

  it('flags tokens that are only available as utility classes', () => {
    expect(result.utilityTokens).toEqual(['--cm-surface-utility']);
  });

  it('builds a report without line numbers or warning', () => {
    const report = buildReport(result);
    expect(report).not.toContain('failed verification');
    expect(report).not.toMatch(/\.scss:\d+/);
    expect(report).toContain('`--cm-surface-utility` (utility class)');
  });
});

describe('fixture variations', () => {
  let tmp;
  const copyFixture = () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'token-analysis-'));
    fs.cpSync(FIXTURE, tmp, { recursive: true });
    return tmp;
  };
  const append = (root, file, text) =>
    fs.appendFileSync(path.join(root, 'src', file), text);

  afterEach(() => {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
    tmp = null;
  });

  it('reports a token that is used but never defined, without blocking', () => {
    const root = copyFixture();
    append(
      root,
      'components/summary/summary.scss',
      '.x { color: var(--cm-on-surface-typo); }\n',
    );
    const result = run(root);
    expect(Object.keys(result.undefinedTokens)).toEqual([
      '--cm-on-surface-typo',
    ]);
    expect(result.problems).toEqual([]);
    expect(buildReport(result)).toContain(
      '| `--cm-on-surface-typo` | `src/components/summary/summary.scss` |',
    );
  });

  it('blocks on a token outside the known categories', () => {
    const root = copyFixture();
    append(
      root,
      'themes/ec/_custom-properties.scss',
      ':root { --cm-weird: red; }\n',
    );
    const result = run(root);
    expect(result.problems).toEqual([
      'Token --cm-weird has no category (border/surface/on-surface).',
    ]);
    expect(buildReport(result)).toContain('This report failed verification');
  });
});

describe('helpers', () => {
  it('categorises base and prefixed tokens', () => {
    expect(tokenCategory('--cm-border')).toBe('border');
    expect(tokenCategory('--cm-border-low')).toBe('border');
    expect(tokenCategory('--cm-on-surface')).toBe('on-surface');
    expect(tokenCategory('--cm-on-surface-1')).toBe('on-surface');
    expect(tokenCategory('--cm-surface-low')).toBe('surface');
    expect(tokenCategory('--cm-surfaces')).toBeNull();
  });

  it('decodes source map mappings', () => {
    // Line 1: col 0 -> source 0, line 1; line 2: col 2 -> source 0, line 2.
    expect(decodeMappings('AAAA;EACA')).toEqual([[[0, 0, 0]], [[2, 0, 1]]]);
  });
});
