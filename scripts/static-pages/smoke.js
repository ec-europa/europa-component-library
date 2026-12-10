// Builds and verifies the tracked fixtures/ pages for EC and EU, so CI
// catches a script, preset layout or demo-data change that breaks the
// pipeline. Needs the presets built first (pnpm build:presets).
// Run: node scripts/static-pages/smoke.js

const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const FIXTURES = path.join(__dirname, 'fixtures');
const DIST = path.join(__dirname, 'dist');

let failed = false;
for (const page of fs.readdirSync(FIXTURES)) {
  const outDir = path.join(DIST, page);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.cpSync(path.join(FIXTURES, page), outDir, { recursive: true });

  for (const system of ['ec', 'eu']) {
    for (const script of ['build.js', 'verify.js']) {
      const { status } = spawnSync(
        process.execPath,
        [path.join(__dirname, script), page, system],
        { stdio: 'inherit' },
      );
      if (status !== 0) {
        console.error(`\n${script} failed for ${page} (${system})\n`);
        failed = true;
        break;
      }
    }
  }
}

process.exit(failed ? 1 : 0);
