#!/usr/bin/env node
// Full-page screenshot of a built page, for comparing with its design.
// Serves the page with serve.js on a scratch port, drives a headless
// Chromium over the DevTools protocol (Node's built-in WebSocket, no
// dependency), and saves dist/{page}/source/page-screenshot.png.
//
// Run: node scripts/static-pages/screenshot.js {page} [width]
//   width defaults to 1280 (match the Figma frame's width).
//   CHROMIUM=/path/to/chrome overrides the browser lookup.

const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn, execFileSync } = require('child_process');

const [PAGE, WIDTH = '1280'] = process.argv.slice(2);
if (!PAGE) {
  console.error('Usage: screenshot.js {page} [width]');
  process.exit(1);
}
const PAGE_DIR = path.join(__dirname, 'dist', PAGE);
const OUT = path.join(PAGE_DIR, 'source', 'page-screenshot.png');
const PORT = 20000 + (process.pid % 10000);
const DEBUG_PORT = PORT + 1;

function findBrowser() {
  if (process.env.CHROMIUM) {
    return process.env.CHROMIUM;
  }
  for (const name of [
    'chromium',
    'chromium-browser',
    'google-chrome',
    'google-chrome-stable',
  ]) {
    try {
      return execFileSync('which', [name]).toString().trim();
    } catch {
      // try the next one
    }
  }
  throw new Error('No Chromium or Chrome found: set CHROMIUM=/path/to/it');
}

// GET a URL and resolve its body.
const get = (url) =>
  new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let body = '';
        res.on('data', (d) => (body += d));
        res.on('end', () => resolve(body));
      })
      .on('error', reject);
  });

async function retry(fn, tries = 60, delay = 250) {
  for (let i = 0; i < tries; i += 1) {
    try {
      return await fn();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw new Error('timed out');
}

// Minimal DevTools protocol client.
function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener('message', ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) {
        reject(new Error(msg.error.message));
      } else {
        resolve(msg.result);
      }
    } else if (msg.method && listeners.has(msg.method)) {
      listeners.get(msg.method)(msg.params);
      listeners.delete(msg.method);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      id += 1;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const once = (method) =>
    new Promise((resolve) => listeners.set(method, resolve));
  return new Promise((resolve, reject) => {
    ws.addEventListener('open', () => resolve({ send, once, ws }));
    ws.addEventListener('error', reject);
  });
}

async function main() {
  if (!fs.existsSync(path.join(PAGE_DIR, `${PAGE}.html`))) {
    throw new Error(
      `Build the page first: node scripts/static-pages/build.js ${PAGE}`,
    );
  }
  const server = spawn(
    'node',
    [path.join(__dirname, 'serve.js'), String(PORT)],
    {
      stdio: 'ignore',
    },
  );
  const browser = spawn(
    findBrowser(),
    [
      '--headless=new',
      `--remote-debugging-port=${DEBUG_PORT}`,
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--window-size=${WIDTH},1000`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  try {
    const targets = await retry(() =>
      get(`http://127.0.0.1:${DEBUG_PORT}/json`).then(JSON.parse),
    );
    const target = targets.find((t) => t.type === 'page');
    const cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: Number(WIDTH),
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const loaded = cdp.once('Page.loadEventFired');
    await retry(() => get(`http://localhost:${PORT}/${PAGE}/${PAGE}.html`));
    await cdp.send('Page.navigate', {
      url: `http://localhost:${PORT}/${PAGE}/${PAGE}.html`,
    });
    await loaded;
    // Let ECL's JS and the Webtools icons settle, and lazy images load.
    await cdp.send('Runtime.evaluate', {
      expression: `(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 800) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 100));
        }
        window.scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 2500));
      })()`,
      awaitPromise: true,
    });
    const { result } = await cdp.send('Runtime.evaluate', {
      expression: 'document.documentElement.scrollHeight',
    });
    const height = result.value;
    const shot = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: Number(WIDTH), height, scale: 1 },
    });
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, Buffer.from(shot.data, 'base64'));
    console.log(
      `Saved ${path.relative(process.cwd(), OUT)} (${WIDTH}x${height})`,
    );
    cdp.ws.close();
  } finally {
    browser.kill();
    server.kill();
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
