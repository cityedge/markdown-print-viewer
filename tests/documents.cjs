// Open documents through the picker, drop and PWA launch queue, then switch back and export.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { createRequire } = require('node:module');
const dependency = process.env.MPV_TEST_NODE_MODULES
  ? createRequire(path.join(process.env.MPV_TEST_NODE_MODULES, '_mpv.cjs')) : require;
const { chromium } = dependency('playwright');
const JSZip = dependency('jszip');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const version = JSON.parse(read('licenses/dependencies.json')).appVersion;
const output = path.join(__dirname, 'tmp', version, 'documents');
fs.mkdirSync(output, { recursive: true });
// Provide an unrelated image by the viewer to catch accidental use of the page's own base URL.
const placeholder = '<svg xmlns="http://www.w3.org/2000/svg" width="5" height="5"></svg>';
fs.writeFileSync(path.join(output, 'fig.svg'), placeholder);
fs.copyFileSync(path.join(root, 'offline/index.html'), path.join(output, 'index.html'));
const assets = new Map([...read('offline/index.html').matchAll(/<!-- [^\n]*source: (https:[^ ]+) -->\s*<script>([\s\S]*?)<\/script>/g)]
  .map(m => [m[1], m[2]]));
const file = (name, source) => ({ name, mimeType: 'text/markdown', buffer: Buffer.from(source) });
const first = file('設計メモ.md', '# 最初の文書\n\n<details><summary>内容</summary>保存された状態</details>\n\n```mermaid\nflowchart LR\nA[受付] --> B[確認]\n```\n\n' + '続きです。\n\n'.repeat(120));
const second = file('比較資料.md', '# 比較資料\n\n別の文書です。');
const third = file('設計メモ.md', '# 同名の別文書');
const manifest = JSON.parse(read('manifest.webmanifest'));
assert.equal(manifest.launch_handler.client_mode, 'navigate-new');
assert.equal(manifest.file_handlers[0].launch_type, 'multiple-clients');
assert(manifest.file_handlers[0].accept['text/markdown'].includes('.md'));
const results = [];
const ready = (page, heading) => page.waitForFunction(h =>
  document.querySelector('#rendered h1')?.textContent === h &&
  document.querySelector('#rendered').getAttribute('aria-busy') === 'false' &&
  !document.querySelector('#wordBtn').disabled, heading, { timeout: 12000 });
const names = page => page.locator('#documentTabs .tab-name');
const closeButtons = page => page.locator('#documentTabs .tab-close');
const active = page => page.locator('#documentTabs [aria-pressed=true]');
const snapshot = (page, name) => page.screenshot({ path: path.join(output, name + '.png') });
async function checkTabs(page, label) {
  assert.equal(await page.title(), 'Markdown Print Viewer');
  assert(await page.locator('#openBtn').isVisible());
  assert(await page.locator('#documentTabs').isHidden());
  await page.locator('#fileInput').setInputFiles(first);
  await ready(page, '最初の文書');
  assert(await page.locator('#documentTabs').isHidden());
  const originalDiagram = await page.locator('#rendered img').getAttribute('src');
  await page.locator('#rendered summary').click();
  await page.evaluate(() => window.scrollTo(0, 900));
  const y = await page.evaluate(() => window.scrollY);
  assert(y > 500);
  await page.locator('#fileInput').setInputFiles([second, third]);
  await ready(page, '比較資料');
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  assert.deepEqual(await names(page).allTextContents(), ['設計メモ.md', '比較資料.md', '設計メモ.md (2)']);
  assert.equal(await active(page).innerText(), '比較資料.md');
  assert.equal(await page.locator('#rendered').count(), 1);
  await names(page).nth(2).click();
  await ready(page, '同名の別文書');
  await names(page).first().click();
  await ready(page, '最初の文書');
  assert(Math.abs(await page.evaluate(() => window.scrollY) - y) < 2);
  assert(await page.locator('details').evaluate(el => el.open));
  assert.equal(await page.locator('#rendered img').getAttribute('src'), originalDiagram);
  await page.evaluate(() => window.scrollTo(0, 0));
  await snapshot(page, label + '-desktop');
  await names(page).first().press('ArrowRight');
  await ready(page, '比較資料');
  assert.equal(await page.title(), '比較資料.md — Markdown Print Viewer');
  await page.emulateMedia({ media: 'print' });
  assert(await page.locator('#documentTabs').isHidden());
  assert.equal(await page.locator('#rendered h1').count(), 1);
  assert(!(await page.locator('body').innerText()).includes('最初の文書'));
  await page.emulateMedia({ media: 'screen' });
  const pending = page.waitForEvent('download');
  await page.locator('#wordBtn').click();
  const download = await pending;
  assert.equal(download.suggestedFilename(), '比較資料.docx');
  const word = await JSZip.loadAsync(fs.readFileSync(await download.path()));
  const xml = await word.file('word/document.xml').async('string');
  assert(xml.includes('別の文書です。') && !xml.includes('続きです。'));
  await closeButtons(page).last().click();
  await ready(page, '比較資料');
  await closeButtons(page).last().click();
  await ready(page, '最初の文書');
  await page.evaluate(() => {
    const dataTransfer = new DataTransfer();
    for (const name of ['議事録.md', '追加資料.md', '比較用の長い名前のメモファイル.md']) {
      dataTransfer.items.add(new File(['# ' + name], name, { type: 'text/markdown' }));
    }
    dataTransfer.items.add(new File(['not markup'], 'binary.png', { type: 'image/png' }));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer }));
  });
  await ready(page, '議事録.md');
  assert.equal(await names(page).count(), 4);
  await page.setViewportSize({ width: 390, height: 844 });
  await names(page).nth(1).press('End');
  await ready(page, '比較用の長い名前のメモファイル.md');
  assert(await active(page).evaluate(el => {
    const r = el.parentElement.getBoundingClientRect();
    return r.left >= 0 && r.right <= innerWidth + 1 && document.documentElement.scrollWidth <= innerWidth;
  }));
  await snapshot(page, label + '-mobile');
  await page.locator('#langBtn').click();
  assert.equal(await closeButtons(page).last().getAttribute('aria-label'), 'Close 比較用の長い名前のメモファイル.md');
  await page.locator('#brandToggle').click();
  assert(await page.locator('#documentTabs').isHidden());
  await page.locator('#brandToggle').click();
  await page.setViewportSize({ width: 1440, height: 920 });
  for (let i = 0; i < 4; i++) await closeButtons(page).last().click();
  assert(await page.locator('#emptyState').isVisible());
  assert(await page.locator('#wordBtn').isDisabled());
  assert(await page.locator('#printBtn').isDisabled());
  assert.equal(await page.title(), 'Markdown Print Viewer');
  assert(!await page.evaluate(() => JSON.stringify(localStorage).includes('設計メモ')));
  results.push(label + ': multi-select, drop, duplicate names, scroll, Mermaid reuse, print isolation, Word content, keyboard and mobile passed');
}
async function checkFolders(page, label) {
  for (const folder of ['first', 'other']) {
    const dir = path.join(output, folder);
    fs.mkdirSync(dir, { recursive: true });
    const doc = path.join(dir, 'README.md');
    fs.writeFileSync(doc, '# ' + folder + '\n\n![fig](fig.svg)');
    // Identical filenames, sizes and timestamps must not mix the two folders.
    fs.utimesSync(doc, 1700000000, 1700000000);
    fs.writeFileSync(path.join(dir, 'fig.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="' + (folder === 'first' ? 120 : 180) + '" height="30"><text y="15">' + folder + '</text></svg>');
    if (folder === 'other') {
      await page.locator('#fileInput').setInputFiles(doc);
      await ready(page, 'other');
      assert(!((await page.locator('#folderStatus').innerText()).includes('first')));
    }
    await page.locator('#folderInput').setInputFiles(dir);
    await ready(page, folder);
    await page.waitForFunction(f => document.querySelector('#folderStatus').textContent.includes(f), folder);
  }
  for (const [index, folder, width] of [[0, 'first', 120], [1, 'other', 180]]) {
    await names(page).nth(index).click();
    await ready(page, folder);
    assert((await page.locator('#folderStatus').innerText()).includes(folder));
    const restored = await page.locator('#rendered img').evaluate(async img => { await img.decode(); return img.naturalWidth; });
    assert.equal(restored, width);
  }
  results.push(label + ': separate folders and same-named relative images passed');
}
async function checkLaunch(page) {
  // Emulate browsers which deliver several handles to one window, and repeated OS launches.
  await page.evaluate(() => {
    const handle = (name, delay) => ({ kind: 'file', getFile: async () => {
      if (delay) await new Promise(resolve => setTimeout(resolve, delay));
      return new File(['# ' + name], name + '.md', { type: 'text/markdown' });
    } });
    window.receiveLaunch({ files: [handle('Windows A', 120)] });
    window.receiveLaunch({ files: [handle('Windows B'), { kind: 'file', getFile() { throw Error('not readable'); } }, handle('Windows C')] });
  });
  await ready(page, 'Windows B');
  assert.deepEqual((await names(page).allTextContents()).slice(-3), ['Windows A.md', 'Windows B.md', 'Windows C.md']);
  await names(page).last().click();
  await ready(page, 'Windows C');
  await names(page).nth(2).click();
  await ready(page, 'Windows A');
  await page.evaluate(() => window.receiveLaunch({ files: [{ kind: 'file', getFile() { throw Error('cancelled'); } }] }));
  await ready(page, 'Windows A');
  assert.equal(await names(page).count(), 5);
  results.push('PWA launch queue simulation: successive launches, batched handles and unreadable files preserve earlier tabs');
}
(async () => {
  let browser;
  const server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
    if (name === 'fig.svg') {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
      res.end(placeholder);
      return;
    }
    if (!['index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','service-worker.js','licenses.html'].includes(name)) {
      res.writeHead(404).end(); return;
    }
    const type = { '.html': 'text/html; charset=utf-8', '.webmanifest': 'application/manifest+json', '.js': 'text/javascript', '.png': 'image/png' };
    res.writeHead(200, { 'Content-Type': type[path.extname(name)] });
    res.end(fs.readFileSync(path.join(root, name)));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    browser = await chromium.launch({ headless: true });
    for (const edition of ['standard', 'offline']) {
      const standard = edition === 'standard';
      const context = await browser.newContext({ viewport: {width: 1440, height: 920}, serviceWorkers: 'block', offline: !standard });
      if (standard) {
        await context.route('https://cdn.jsdelivr.net/**', route => route.fulfill({ body: assets.get(route.request().url()), contentType: 'text/javascript' }));
        await context.addInitScript(() => {
          Object.defineProperty(window, 'launchQueue', { value: { setConsumer(fn) { window.receiveLaunch = fn; } } });
        });
      }
      const errors = [], requests = [];
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('request', req => { if (/^https?:/.test(req.url())) requests.push(req.url()); });
      const url = standard ? 'http://127.0.0.1:' + server.address().port + '/' : pathToFileURL(path.join(output, 'index.html')).href;
      await page.goto(url);
      if (standard) {
        const session = await context.newCDPSession(page);
        const parsed = await session.send('Page.getAppManifest');
        assert.deepEqual(parsed.errors, []);
        assert.equal(JSON.parse(parsed.data).launch_handler.client_mode, 'navigate-new');
        assert.equal(JSON.parse(parsed.data).file_handlers[0].launch_type, 'multiple-clients');
      }
      await checkTabs(page, edition);
      await checkFolders(page, edition);
      if (standard) await checkLaunch(page);
      else assert.deepEqual(requests, []);
      assert.deepEqual(errors, []);
      await context.close();
    }
    console.log(results.join('\n'));
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
