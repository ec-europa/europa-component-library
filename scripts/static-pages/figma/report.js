#!/usr/bin/env node
/**
 * Turns dist/{page}/figma-report.md into dist/{page}/figma-report.html, a page
 * to share with designers, developers and managers: a summary in numbers, the
 * Figma render and the built page side by side, then the report with its flags
 * grouped by who has to act. No dependency: the report's Markdown is the small
 * subset the skill writes (headings, tables, lists, code, bold, links).
 *
 * Open it through serve.js (http://localhost:8080/{page}/figma-report.html):
 * it links to the page and to the images in source/. With --standalone, the
 * images are embedded (JPEG) in one file to send to people without the repo.
 *
 * Usage: node scripts/static-pages/figma/report.js {page} [--standalone]
 */
const fs = require('fs');
const path = require('path');

const { execFileSync } = require('child_process');

const PAGE = process.argv[2];
const STANDALONE = process.argv.includes('--standalone');
if (!PAGE) {
  console.error('Usage: report.js {page}');
  process.exit(1);
}
const DIR = path.join(__dirname, '..', 'dist', PAGE);
const MD = path.join(DIR, 'figma-report.md');
if (!fs.existsSync(MD)) {
  console.error(
    `No ${path.relative(process.cwd(), MD)}: write the report first.`,
  );
  process.exit(1);
}

// Flag categories (figma-export.md) and who acts on them.
// [category, who acts, what it means, label under the count]
const AUDIENCES = [
  [
    'Page vs ECL',
    'Designers',
    'The design uses something ECL does not have.',
    'design points to review',
  ],
  [
    'To confirm',
    'ECL and design teams',
    'Choices made with less than full confidence.',
    'choices to confirm',
  ],
  [
    'Figma library vs ECL',
    'Figma library maintainers',
    'The Figma library draws a component differently from ECL.',
    'Figma library differences',
  ],
  [
    'Advisory',
    'Anyone, optional',
    'Differs from usage guidance; no action needed.',
    'advisory notes',
  ],
];

const escape = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) =>
  escape(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const cells = (line) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());

// Markdown subset -> HTML.
function render(md) {
  const lines = md.split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const heading = line.match(/^(#{1,4}) (.*)$/);
    if (heading) {
      const level = heading[1].length;
      out.push(
        `<h${level} id="${slug(heading[2])}">${inline(heading[2])}</h${level}>`,
      );
      i += 1;
    } else if (/^\s*\|/.test(line)) {
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        rows.push(lines[i]);
        i += 1;
      }
      const [head, , ...body] = rows;
      out.push(
        `<div class="table"><table><thead><tr>${cells(head)
          .map((c) => `<th>${inline(c)}</th>`)
          .join('')}</tr></thead><tbody>${body
          .map(
            (r) =>
              `<tr>${cells(r)
                .map((c) => `<td>${inline(c)}</td>`)
                .join('')}</tr>`,
          )
          .join('')}</tbody></table></div>`,
      );
    } else if (/^\s*([-*]|\d+\.) /.test(line)) {
      const ordered = /^\s*\d+\. /.test(line);
      const items = [];
      while (i < lines.length && lines[i].trim()) {
        if (/^\s*([-*]|\d+\.) /.test(lines[i])) {
          items.push(lines[i].replace(/^\s*([-*]|\d+\.) /, ''));
        } else {
          items[items.length - 1] += ` ${lines[i].trim()}`;
        }
        i += 1;
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(
        `<${tag}>${items.map((it) => `<li>${inline(it)}</li>`).join('')}</${tag}>`,
      );
    } else if (/^```/.test(line)) {
      const code = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) {
        code.push(lines[i]);
        i += 1;
      }
      i += 1;
      out.push(`<pre><code>${escape(code.join('\n'))}</code></pre>`);
    } else if (line.trim()) {
      const para = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#|\s*\||\s*([-*]|\d+\.) |```)/.test(lines[i])
      ) {
        para.push(lines[i].trim());
        i += 1;
      }
      out.push(`<p>${inline(para.join(' '))}</p>`);
    } else {
      i += 1;
    }
  }
  return out.join('\n');
}

// Sections by '## ' heading; flag categories by '### ' inside 'Flags'.
const md = fs.readFileSync(MD, 'utf8');
const [title, ...rest] = md.split('\n');
const body = rest.join('\n');
const sections = {};
let intro = '';
body.split(/^## /m).forEach((chunk, n) => {
  if (n === 0) {
    intro = chunk;
    return;
  }
  const [name, ...content] = chunk.split('\n');
  sections[name.trim()] = content.join('\n');
});
const sectionNamed = (re) =>
  Object.keys(sections).find((name) => re.test(name));
const flagsName = sectionNamed(/^flags/i);
const flagGroups = {};
if (flagsName) {
  sections[flagsName].split(/^### /m).forEach((chunk, n) => {
    if (n > 0) {
      const [name, ...content] = chunk.split('\n');
      flagGroups[name.trim()] = content.join('\n');
    }
  });
}
const countItems = (text = '') =>
  text.split('\n').filter((l) => /^([-*]|\d+\.) /.test(l)).length;
const countRows = (text = '') =>
  Math.max(text.split('\n').filter((l) => /^\s*\|/.test(l)).length - 2, 0);

const decisions = sections[sectionNamed(/^decisions/i)];
const comparison = sections[sectionNamed(/^visual comparison/i)];
const blocks = countRows(decisions);
const differences = countItems(comparison) || countRows(comparison);

const stat = (value, label, href) =>
  `<a class="stat" href="#${href}"><span class="value">${value}</span><span class="label">${label}</span></a>`;
const stats = [
  stat(
    blocks,
    'design blocks mapped to ECL',
    slug(sectionNamed(/^decisions/i) || ''),
  ),
  ...AUDIENCES.filter(([name]) => flagGroups[name] !== undefined).map(
    ([name, , , label]) =>
      stat(countItems(flagGroups[name]), label, slug(name)),
  ),
  stat(differences, 'visual differences left', 'compare'),
].join('');

const audiencesHtml = AUDIENCES.filter(
  ([name]) => flagGroups[name] !== undefined,
)
  .map(
    ([name, who, meaning]) => `
  <section class="audience" id="${slug(name)}">
    <h3>${escape(name)} <span class="who">For: ${escape(who)}</span></h3>
    <p class="meaning">${escape(meaning)}</p>
    ${render(flagGroups[name])}
  </section>`,
  )
  .join('');

const others = Object.keys(sections)
  .filter((name) => name !== flagsName)
  .map(
    (name) =>
      `<section><h2 id="${slug(name)}">${inline(name)}</h2>${render(sections[name])}</section>`,
  );
const flagsHtml = flagsName
  ? `<section><h2 id="flags">Flags, by who acts</h2>${audiencesHtml}</section>`
  : '';
// Flags right after the decisions: what needs someone's attention comes first.
const decisionsIndex = Object.keys(sections)
  .filter((name) => name !== flagsName)
  .findIndex((name) => /^decisions/i.test(name));
others.splice(decisionsIndex + 1, 0, flagsHtml);

const hasImages = ['figma-render.png', 'page-screenshot.png'].every((f) =>
  fs.existsSync(path.join(DIR, 'source', f)),
);
// Image source: a relative link, or (standalone) the image as a JPEG data URI.
const imageSrc = (file) => {
  if (!STANDALONE) {
    return `source/${file}`;
  }
  const jpeg = execFileSync('convert', [
    path.join(DIR, 'source', file),
    '-quality',
    '80',
    'jpeg:-',
  ]);
  return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
};
const compareHtml = hasImages
  ? `<section><h2 id="compare">Figma design and ECL page</h2>
  <p>Left: the Figma frame. Right: the page built with ECL components. Scroll to compare${STANDALONE ? '' : `; <a href="${PAGE}.html">open the page</a> to try it`}.</p>
  <div class="compare"><figure><figcaption>Figma</figcaption><img src="${imageSrc('figma-render.png')}" alt="Figma render of the frame"></figure><figure><figcaption>ECL page</figcaption><img src="${imageSrc('page-screenshot.png')}" alt="Screenshot of the built page"></figure></div></section>`
  : `<section><h2 id="compare">Figma design and ECL page</h2><p>No render or screenshot yet: run <code>screenshot.js ${escape(PAGE)} --render &lt;render.json&gt;</code>.</p></section>`;

const toc = [
  ['compare', 'Design and page'],
  ...Object.keys(sections).map((name) =>
    name === flagsName ? ['flags', 'Flags'] : [slug(name), name],
  ),
]
  .map(([id, label]) => `<a href="#${id}">${escape(label)}</a>`)
  .join('');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title.replace(/^#\s*/, ''))}</title>
<style>
  :root { --ink: #1d1d27; --muted: #5c5c6b; --line: #dcdce4; --soft: #f5f5f8; --accent: #3a56d4; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 15px/1.55 system-ui, -apple-system, 'Segoe UI', sans-serif; color: var(--ink); }
  header { padding: 32px 40px 24px; border-bottom: 1px solid var(--line); }
  header h1 { margin: 0 0 8px; font-size: 26px; }
  header p { margin: 4px 0; color: var(--muted); }
  header .how { max-width: 820px; margin-top: 12px; color: var(--ink); }
  nav { position: sticky; top: 0; z-index: 1; display: flex; gap: 4px; flex-wrap: wrap; padding: 8px 40px; background: #fff; border-bottom: 1px solid var(--line); }
  nav a { padding: 4px 10px; border-radius: 4px; color: var(--ink); text-decoration: none; font-size: 14px; }
  nav a:hover { background: var(--soft); }
  main { padding: 0 40px 64px; max-width: 1400px; }
  .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin: 24px 0 8px; }
  .stat { display: flex; flex-direction: column; padding: 16px; border: 1px solid var(--line); border-radius: 8px; color: var(--ink); text-decoration: none; }
  .stat:hover { border-color: var(--accent); }
  .stat .value { font-size: 30px; font-weight: 600; }
  .stat .label { color: var(--muted); font-size: 14px; }
  h2 { margin: 48px 0 12px; font-size: 21px; scroll-margin-top: 56px; }
  h3 { margin: 28px 0 4px; font-size: 17px; scroll-margin-top: 56px; }
  .who { margin-left: 8px; padding: 2px 8px; border-radius: 10px; background: var(--soft); color: var(--muted); font-size: 13px; font-weight: 500; }
  .meaning { margin: 0 0 8px; color: var(--muted); }
  .audience { padding: 4px 20px 12px; margin: 12px 0; border-left: 3px solid var(--accent); background: #fafafc; }
  .table { overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; font-size: 14px; }
  th, td { padding: 8px 10px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
  th { background: var(--soft); font-weight: 600; }
  code { padding: 1px 4px; border-radius: 3px; background: var(--soft); font-size: 13px; }
  pre { padding: 12px; overflow-x: auto; background: var(--soft); }
  li { margin: 4px 0; }
  .compare { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; max-height: 80vh; overflow-y: auto; border: 1px solid var(--line); border-radius: 8px; padding: 12px; }
  .compare figure { margin: 0; }
  .compare figcaption { position: sticky; top: 0; padding: 4px 0; background: #fff; font-weight: 600; }
  .compare img { width: 100%; display: block; border: 1px solid var(--line); }
</style>
</head>
<body>
<header>
  <h1>${inline(title.replace(/^#\s*/, ''))}</h1>
  ${render(intro)}
  <p class="how">How it was made: an AI assistant read the Figma frame's export,
  matched each block to an ECL component, built the page from real ECL markup,
  and compared it with the Figma render. It reproduces the design only with
  what ECL offers; anything else is listed below for a person to decide.</p>
  <p>${STANDALONE ? '' : `<a href="${PAGE}.html">Open the built page</a> · `}Generated ${new Date().toISOString().slice(0, 10)}</p>
</header>
<nav>${toc}</nav>
<main>
  <div class="stats">${stats}</div>
  ${compareHtml}
  ${others.join('\n')}
</main>
</body>
</html>
`;

const outFile = path.join(
  DIR,
  STANDALONE ? `${PAGE}-figma-report.html` : 'figma-report.html',
);
fs.writeFileSync(outFile, html);
console.log(
  STANDALONE
    ? `Wrote ${path.relative(process.cwd(), outFile)} (${Math.round(html.length / 1024)} KB, one file to share)`
    : `Wrote ${path.relative(process.cwd(), outFile)}: open http://localhost:8080/${PAGE}/figma-report.html with serve.js running`,
);
