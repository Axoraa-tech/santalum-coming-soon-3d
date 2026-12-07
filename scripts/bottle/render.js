// Renders a bottle in headless Chromium and writes it, cut out, as a PNG with alpha.
//   node scripts/bottle/render.js          the Santalum bottle for the hero bowl (render.html)
//                                          -> assets/hero-src/bottle.png, for scripts/place-bottle.py
//   node scripts/bottle/render.js vessel   the red sanders attar bottle for the gallery (vessel.html)
//                                          -> assets/pieces-src/vessel.png, for scripts/bottle/vessel.py
// Needs Playwright with Chromium, and three in node_modules. The repository root is served at
// http://render.local/ through Playwright's request routing, so no web server is needed. Query
// parameters for the page can follow, e.g.  node scripts/bottle/render.js vessel "spin=40&key=2"
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const JOBS = {
  hero: { page: 'render.html', out: path.join(ROOT, 'assets', 'hero-src', 'bottle.png') },
  vessel: { page: 'vessel.html', out: path.join(ROOT, 'assets', 'pieces-src', 'vessel.png') },
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

(async () => {
  const job = JOBS[process.argv[2] || 'hero'];
  if (!job) throw new Error(`unknown bottle "${process.argv[2]}": ${Object.keys(JOBS).join(' or ')}`);
  const qs = process.argv[3] || '';
  const OUT = process.env.OUT || job.out;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 700, height: 760 } });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.route('http://render.local/**', (route) => {
    const rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, '');
    const file = path.resolve(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ status: 200, body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
  });
  const shots = {};
  for (const mode of ['beauty', 'mask']) {
    await page.goto(`http://render.local/scripts/bottle/${job.page}?${qs}&mode=${mode}`);
    await page.waitForFunction(() => window.__done, null, { timeout: 120000 });
    shots[mode] = await page.evaluate(() => window.__done);
  }
  // the beauty pass, with the mask pass as its alpha, trimmed to the bottle
  const png = await page.evaluate(async ({ beauty, mask }) => {
    const read = async (src) => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      return x.getImageData(0, 0, c.width, c.height);
    };
    const b = await read(beauty), m = await read(mask);
    let x0 = b.width, y0 = b.height, x1 = 0, y1 = 0;
    for (let i = 0; i < b.data.length; i += 4) {
      const a = m.data[i];
      b.data[i + 3] = a;
      if (a) { const p = i / 4, x = p % b.width, y = (p / b.width) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    }
    const pad = 4;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(b.width - 1, x1 + pad); y1 = Math.min(b.height - 1, y1 + pad);
    const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
    c.getContext('2d').putImageData(b, -x0, -y0);
    return c.toDataURL('image/png');
  }, shots);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, Buffer.from(png.split(',')[1], 'base64'));
  console.log('wrote', OUT);
  await browser.close();
})();
