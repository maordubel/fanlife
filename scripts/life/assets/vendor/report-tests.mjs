import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createOutputDirectory, contactSheetHtml, listReferenceImages } from './world-check-report.mjs';

test('references are found in per-camera folders, the layout refs.mjs writes', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'world-check-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const refs = path.join(root, 'refs');
  for (const dir of ['hero', 'wide', '.cache']) fs.mkdirSync(path.join(refs, dir), { recursive: true });
  for (const file of ['hero/01-lake.jpg', 'hero/02-lake.JPEG', 'wide/01-valley.webp', 'loose.png', 'CREDITS.md',
    'REJECTED.txt', 'hero/.DS_Store', '.cache/skip.jpg', 'wide/notes.txt']) fs.writeFileSync(path.join(refs, file), '');
  fs.mkdirSync(path.join(refs, 'folder.jpg'));

  const found = listReferenceImages(refs).map((f) => path.relative(refs, f).split(path.sep).join('/'));

  assert.deepEqual(found, ['hero/01-lake.jpg', 'hero/02-lake.JPEG', 'loose.png', 'wide/01-valley.webp']);
});

test('a missing references folder, or a file in its place, gives no references', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'world-check-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'refs-file'), '');

  assert.deepEqual(listReferenceImages(path.join(root, 'refs')), []);
  assert.deepEqual(listReferenceImages(path.join(root, 'refs-file')), []);
});

test('contact-sheet labels a reference with its camera folder', () => {
  const metric = { brightness: 0.5, contrast: 0.2, saturation: 0.3 };
  const html = contactSheetHtml({
    target: 'http://localhost:5173/', W: 1280, H: 720, softwareGL: true, perf: { fps: 0 }, hard: [], warn: [],
    shots: [], refMetrics: [{ file: '/project/refs/hero/01-lake.jpg', name: 'hero/01-lake.jpg', m: metric }], motion: [],
    toDataUrl: () => 'data:image/png;base64,',
  });

  assert.match(html, /<b>hero\/01-lake\.jpg<\/b>/);
});

test('output creation preserves existing project files and previous reports', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'world-check-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'src'));
  fs.writeFileSync(path.join(root, 'src', 'scene.js'), 'existing scene');
  fs.writeFileSync(path.join(root, 'report.md'), 'previous report');

  const output = createOutputDirectory(root);

  assert.ok(fs.existsSync(path.join(root, 'src', 'scene.js')), 'project source must survive');
  assert.equal(fs.readFileSync(path.join(root, 'report.md'), 'utf8'), 'previous report');
  assert.equal(path.dirname(output), root);
  assert.ok(fs.statSync(path.join(output, 'shots')).isDirectory());
});

test('successive runs have separate artifacts under a newly created output root', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'world-check-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const outputRoot = path.join(root, 'new', 'reports');
  const first = createOutputDirectory(outputRoot);
  fs.writeFileSync(path.join(first, 'report.md'), 'first run');

  const second = createOutputDirectory(outputRoot);

  assert.notEqual(first, second);
  assert.equal(path.dirname(second), outputRoot);
  assert.equal(fs.readFileSync(path.join(first, 'report.md'), 'utf8'), 'first run');
  assert.ok(fs.statSync(path.join(second, 'shots')).isDirectory());
});

test('an output root that is a file is rejected without changing it', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'world-check-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'scene.js');
  fs.writeFileSync(file, 'existing scene');

  assert.throws(() => createOutputDirectory(file));
  assert.equal(fs.readFileSync(file, 'utf8'), 'existing scene');
});

test('contact-sheet diagnostics and labels render as literal text', async (t) => {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true }).catch(() =>
    chromium.launch({ headless: true, channel: 'chrome' }));
  t.after(() => browser.close());
  t.diagnostic(`Browser: Chromium ${browser.version()}`);
  // Leave JavaScript enabled here so escaping is tested independently of the
  // production report page's extra script restrictions.
  const page = await browser.newPage();
  const requests = [];
  await page.route('**/*', (route) => {
    requests.push(route.request().url());
    return route.abort();
  });
  const payload = '<img id="injected" src="https://example.invalid/probe" onerror="globalThis.reportInjected=true"> & "quoted"';
  const label = '<img id="injected-label" src=bad onerror="globalThis.reportInjected=true"> & "quoted"';
  const metric = { brightness: 0.5, contrast: 0.2, saturation: 0.3 };
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jp1sAAAAASUVORK5CYII=';
  await page.setContent(contactSheetHtml({
    target: 'http://localhost:5173/?a=1&b=2', W: 1280, H: 720,
    softwareGL: false, perf: { fps: 60 }, hard: [payload], warn: [payload],
    shots: [{ file: 'shot.png', name: label, m: metric }],
    refMetrics: [{ file: `${label}.png`, m: metric }], motion: ['motion.png'],
    toDataUrl: () => png,
  }));

  assert.equal(await page.locator('#injected, #injected-label').count(), 0);
  assert.equal(await page.locator('.bad').textContent(), `✕ ${payload}`);
  assert.equal(await page.locator('.warn').textContent(), `! ${payload}`);
  assert.deepEqual(await page.locator('figcaption b').allTextContents(), [label, `${label}.png`]);
  assert.equal(await page.evaluate(() => globalThis.reportInjected), undefined);
  assert.deepEqual(requests, []);
  assert.equal(await page.locator('figure img').count(), 3);
  assert.ok(await page.locator('figure img').evaluateAll((images) =>
    images.every((img) => img.complete && img.naturalWidth > 0)));

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'world-check-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const output = createOutputDirectory(root);
  await page.screenshot({ path: path.join(output, 'contact-sheet.png'), fullPage: true });

  // Exercise the report policy separately from escaping with DOM-created nodes.
  await page.evaluate(async () => {
    const script = document.createElement('script');
    script.textContent = 'globalThis.policyBypassed = true';
    document.body.append(script);
    const image = document.createElement('img');
    const failed = new Promise((resolve) => { image.onerror = resolve; });
    image.src = 'https://example.invalid/policy-probe';
    document.body.append(image);
    await failed;
  });
  assert.equal(await page.evaluate(() => globalThis.policyBypassed), undefined);
  assert.deepEqual(requests, []);
});
