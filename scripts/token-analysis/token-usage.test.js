/**
 * Tests for the token usage analysis.
 *
 * The fixture repo (__fixtures__/repo) contains one trap per known way the
 * analysis can go wrong; each trap is documented in its
 * _custom-properties.scss. Expected values are written by hand on purpose:
 * do not replace them with snapshots, and when a new bug is found, add a trap
 * to the fixture and an expectation here before fixing it.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  tokenCategory,
  stripComments,
  conditionalMask,
  parseMapBody,
  leafRead,
  decodeMappings,
  defaultConfig,
  analyse,
} from './token-usage';
import { buildReport } from './analyse-ec-token';

const FIXTURE = path.join(__dirname, '__fixtures__/repo');
const run = (root = FIXTURE) => analyse(defaultConfig(root));
const packages = (result) =>
  Object.fromEntries(
    Object.keys(result.usage)
      .sort()
      .map((token) => [token, Object.keys(result.usage[token]).sort()]),
  );

describe('fixture repo', () => {
  const result = run();

  it('reports no problems', () => {
    expect(result.problems).toEqual([]);
  });

  it('finds exactly the tokens each package uses', () => {
    expect(packages(result)).toEqual({
      '--cm-border': ['divider'],
      '--cm-border-mixin': ['mixins-focus'],
      '--cm-on-surface-1-summary': ['summary'],
      '--cm-surface-alias': ['theme-ec (global aliases)'],
      '--cm-surface-dynamic': ['summary'],
      '--cm-surface-lowest-1-summary': ['summary'],
    });
  });

  it('does not count a token used only as the prefix of a longer one', () => {
    [
      '--cm-on-surface-1',
      '--cm-surface-low',
      '--cm-surface-lowest',
      '--cm-border-low',
    ].forEach((token) => expect(result.usage[token]).toBeUndefined());
  });

  it('ignores tokens in comments', () => {
    expect(result.usage['--cm-on-surface-commented']).toBeUndefined();
    expect(result.sourceUsage['--cm-on-surface-commented']).toBeUndefined();
  });

  it('does not count theme map keys that no package reads', () => {
    expect(result.usage['--cm-on-surface-unread']).toBeUndefined();
    expect(result.unreadKeys).toEqual([
      {
        map: 'summary',
        key: 'unread-color',
        token: '--cm-on-surface-unread',
        where: 'src/themes/ec/variables/_summary.scss:3',
      },
    ]);
  });

  it('lists @if and dynamic-key code that EC does not emit', () => {
    expect(
      result.notEmitted.map((n) => [
        n.token,
        n.pkg,
        n.uses.map((u) => u.reason),
      ]),
    ).toEqual([
      ['--cm-surface-eu-only', 'summary', ['@if']],
      ['--cm-surface-dynamic-unused', 'summary', ['dynamic key']],
    ]);
  });

  it('reports utility-class tokens apart from component usage', () => {
    expect(result.utilityTokens).toEqual(['--cm-surface-utility']);
    expect(result.usage['--cm-surface-utility']).toBeUndefined();
  });

  it('points every usage at the line that emits it', () => {
    expect(result.usage['--cm-surface-lowest-1-summary'].summary).toEqual([
      { evidence: 'src/components/summary/summary.scss:11', reason: null },
    ]);
    expect(result.usage['--cm-border-mixin']['mixins-focus']).toEqual([
      { evidence: 'src/mixins/focus/_mixins.scss:3', reason: null },
    ]);
  });

  it('builds a report without a verification warning', () => {
    const report = buildReport(result);
    expect(report).not.toContain('failed verification');
    // No line numbers in the report: they go stale with every change.
    expect(report).not.toMatch(/\.scss:\d+/);
    expect(report).toContain(
      '| `--cm-surface-eu-only` | summary | @if | `src/components/summary/summary.scss` |',
    );
    expect(report).toContain('`--cm-surface-utility` (utility class)');
  });
});

describe('verification catches inconsistencies', () => {
  let tmp;
  const copyFixture = () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'token-analysis-'));
    fs.cpSync(FIXTURE, tmp, { recursive: true });
    return tmp;
  };
  const append = (root, file, text) =>
    fs.appendFileSync(path.join(root, file), text);

  afterEach(() => {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
    tmp = null;
  });

  it('flags a token used in SCSS that is not in the compiled CSS', () => {
    const root = copyFixture();
    fs.mkdirSync(path.join(root, 'src/components/dead'));
    fs.writeFileSync(
      path.join(root, 'src/components/dead/dead.scss'),
      '.ecl-dead { color: var(--cm-surface-low); }\n',
    );
    expect(run(root).problems).toEqual([
      'Source scan finds --cm-surface-low in dead (src/components/dead/dead.scss:1) but the compiled CSS does not.',
    ]);
  });

  it('reports a token that is used but never defined', () => {
    const root = copyFixture();
    append(
      root,
      'src/components/divider/divider.scss',
      '.x { color: var(--cm-on-surface-typo); }\n',
    );
    const result = run(root);
    expect(result.undefinedTokens).toEqual({
      '--cm-on-surface-typo': ['src/components/divider/divider.scss:4'],
    });
    // A bug in the components, not in the analysis: the report stays valid.
    expect(result.problems).toEqual([]);
    expect(buildReport(result)).toContain('`--cm-on-surface-typo`');
  });

  it('flags a token outside the known categories', () => {
    const root = copyFixture();
    append(
      root,
      'src/themes/ec/_custom-properties.scss',
      ':root { --cm-weird: red; }\n',
    );
    expect(run(root).problems).toEqual([
      'Token --cm-weird has no category (border/surface/on-surface).',
    ]);
  });

  it('marks the report as unverified when written with problems', () => {
    const root = copyFixture();
    append(
      root,
      'src/themes/ec/_custom-properties.scss',
      ':root { --cm-weird: red; }\n',
    );
    expect(buildReport(run(root), { force: true })).toContain(
      'This report failed verification',
    );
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
    expect(tokenCategory('--cm-weird')).toBeNull();
  });

  it('strips comments but keeps urls and positions', () => {
    const source =
      'a: url(http://x.eu); // var(--cm-a)\n/* var(--cm-b) */ b: 1;';
    const stripped = stripComments(source);
    expect(stripped).toHaveLength(source.length);
    expect(stripped).toContain('url(http://x.eu);');
    expect(stripped).not.toContain('--cm-');
  });

  it('detects code inside @if / @else blocks', () => {
    const text = '.a { x: 1; @if $c { y: 2; } @else { z: 3; } w: 4; }';
    const mask = conditionalMask(text);
    expect(mask[text.indexOf('x:')]).toBe(0);
    expect(mask[text.indexOf('y:')]).toBe(1);
    expect(mask[text.indexOf('z:')]).toBe(1);
    expect(mask[text.indexOf('w:')]).toBe(0);
  });

  it('parses nested theme maps into key paths', () => {
    const leaves = parseMapBody(
      "a: var(--cm-x), b: (c: map.get($m, 'k'), d: (e: 1px solid var(--cm-y)))",
      0,
    );
    expect(leaves.map((l) => [l.path.join('.'), l.value])).toEqual([
      ['a', 'var(--cm-x)'],
      ['b.c', "map.get($m, 'k')"],
      ['b.d.e', '1px solid var(--cm-y)'],
    ]);
  });

  it('matches map.get() patterns to map leaves', () => {
    const literal = { keys: ['invalid', 'border-color'], conditional: false };
    const dynamic = { keys: [null, 'background'], conditional: false };
    const parent = { keys: ['font'], conditional: false };
    expect(leafRead(['invalid', 'background-color'], [literal])).toBeNull();
    expect(leafRead(['invalid', 'border-color'], [literal])).toEqual({
      reason: null,
    });
    expect(leafRead(['primary', 'background'], [dynamic])).toEqual({
      reason: 'dynamic key',
    });
    expect(leafRead(['font', 'size'], [parent])).toEqual({ reason: null });
  });

  it('decodes source map mappings', () => {
    // Line 1: col 0 -> source 0, line 1; line 2: col 2 -> source 0, line 2.
    expect(decodeMappings('AAAA;EACA')).toEqual([[[0, 0, 0]], [[2, 0, 1]]]);
  });
});
