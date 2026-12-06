const assert = require('node:assert/strict');
const { mkdir, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');

const base = process.argv[2] || 'http://127.0.0.1:5194/index.template.html';
const output = process.argv[3] || join(__dirname, 'review');
const viewport = { width: 960, height: 580 };
const diagnostics = '[data-testid="world-diagnostics"]';

async function verify() {
  await mkdir(output, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.EDGE_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
  });
  try {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      window.intercomSpeechCalls = 0;
      speechSynthesis.speak = () => { window.intercomSpeechCalls++; };
    });
    const errors = [], models = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('response', response => {
      if (/mansion-.+\.glb$/.test(response.url())) models.push(new URL(response.url()).pathname);
    });
    const state = () => page.locator(diagnostics).evaluate(node => JSON.parse(node.dataset.state));
    const click = name => page.evaluate(label => {
      [...document.querySelectorAll('button')].find(button => button.textContent === label).click();
    }, name);
    const screenshot = name => page.screenshot({ path: join(output, name + '.jpg'), type: 'jpeg', quality: 84 });
    const current = {};

    await page.goto(base + '?review', { waitUntil: 'domcontentloaded' });
    await page.locator('.arrival-splash__start:not([hidden]):enabled').waitFor({ timeout: 120000 });
    await page.locator('.arrival-splash__start').click();
    await page.waitForFunction(selector => {
      const value = JSON.parse(document.querySelector(selector)?.dataset.state ?? '{}');
      return value.ready && !value.landing && !document.querySelector('.arrival-splash');
    }, diagnostics, { timeout: 120000 });
    assert.equal((await state()).elevator, null);
    assert.ok(models.some(model => model.includes('mansion-exterior-v01')));
    assert.ok(!models.some(model => model.includes('mansion-v10')));
    assert.equal(await page.evaluate(() => Boolean(window.__APP.scene.getObjectByName('EntryPlaque'))), false);

    await click('Ingresso · videocitofono');
    const ring = page.locator('[data-testid="intercom-ring"]');
    await ring.waitFor({ timeout: 30000 });
    await page.waitForFunction(selector => JSON.parse(document.querySelector(selector).dataset.state).intercom.frames > 0,
      diagnostics, { timeout: 30000 });
    assert.ok(await page.evaluate(() => window.__APP.scene.getObjectByName('Intercom_MirroredScreen').material.map.isRenderTargetTexture));
    await page.keyboard.press('e');
    const reply = page.getByRole('status').filter({ hasText: 'La casa è chiusa per ora. Ripassa più avanti.' });
    await reply.waitFor({ timeout: 30000 });
    const avatar = reply.getByRole('img', { name: 'Gatto arancione' });
    await avatar.evaluate(image => image.decode());
    assert.equal(await avatar.evaluate(image => image.naturalWidth), 128);
    assert.equal(await page.evaluate(() => window.__APP.inputBlocked), false);
    await screenshot('intercom');
    current.intercom = (await state()).intercom;
    assert.equal(current.intercom.phase, 'idle');
    assert.ok(current.intercom.frames > 0);
    assert.equal(current.intercom.doorOpen, false);
    assert.deepEqual(current.intercom.angles, [0, 0]);
    await ring.click();
    await reply.waitFor({ timeout: 30000 });
    await reply.waitFor({ state: 'hidden', timeout: 6000 });
    assert.equal(await page.evaluate(() => window.intercomSpeechCalls), 0);
    current.blockedPaths = await page.evaluate(() => {
      const { collisionWorld, player } = window.__APP;
      const capsule = { radius: player.colliderRadius, eyeHeight: 2, headClearance: player.headClearance };
      const paths = [
        ['ingresso', [-.98, 1.59, 6.8], [0, 0, -1.08], 2, 6.38],
        ['veranda', [-8.30, 1.49, 1.20], [1.1, 0, 0], 0, -7.88],
        ['voliera', [-8.10, 9.91, .30], [1.1, 0, 0], 0, -7.63],
        ['ponte est', [8.42, 9.90, .10], [-1.12, 0, 0], 0, 7.89],
        ['ponte ovest', [-8.05, 17.2, 3], [1.1, 0, 0], 0, -7.54],
        ['torre est', [12.08, 9.78, .10], [1.09, 0, 0], 0, 12.55],
        ['torre ovest', [-10.68, 17.2, 4.09], [-1.03, 0, 0], 0, -11.16],
      ];
      const origin = [8.25, 0, -2.85];
      const worldPoint = ([x, y, z]) => player.getPosition().clone().set(x * 5 + origin[0], y * 5, z * 5 + origin[2]);
      const blocked = paths.map(([name, [x, y, z], motion, axis, limit]) => {
        const from = worldPoint([x, y + .4, z]);
        const delta = from.clone().set(...motion).multiplyScalar(5);
        const result = collisionWorld.move(from, delta, capsule).position.toArray();
        const end = (result[axis] - origin[axis] - (axis === 1 ? 2 : 0)) / 5;
        return { name, end, limit, blocked: motion[axis] > 0 ? end < limit + .03 : end > limit - .03 };
      });
      // A capsule can slide down the sloped copper without crossing it.
      // Vertical rays check the full former aperture across that slope.
      for (const x of [-.85, .3, 1.8, 3.25, 3.65]) {
        for (const z of [-1.60, -1.045, -.49]) {
          const clear = collisionWorld.hasLineOfSight(worldPoint([x, 35, z]), worldPoint([x, 28.5, z]));
          blocked.push({ name: 'cupola', x, z, blocked: !clear });
        }
      }
      return blocked;
    });
    assert.ok(current.blockedPaths.every(path => path.blocked), JSON.stringify(current.blockedPaths));

    const views = [['Casa · facciata', 'front'], ['Casa · ingresso', 'entry'],
      ['Casa · retro', 'rear'], ['Casa · cupola', 'roof']];
    async function compareViews(samples, suffix = '') {
      for (const [view, name] of views) {
        await click(view);
        await page.waitForTimeout(2500);
        await screenshot(name + suffix);
        const sample = await state();
        samples[name] = { ...sample.performance, collisionTriangles: sample.collisionTriangles };
      }
    }
    await compareViews(current);
    const archive = {};
    await page.goto(base + '?review&mansion=v10', { waitUntil: 'domcontentloaded' });
    await page.locator('.arrival-splash__start:not([hidden]):enabled').waitFor({ timeout: 120000 });
    await compareViews(archive, '-archive');
    assert.ok((await state()).elevator?.cabinHeight > 3.1);
    assert.ok(models.some(model => model.includes('mansion-v10')));
    await click('Ingresso · videocitofono');
    await ring.waitFor({ timeout: 30000 });
    await page.waitForFunction(selector => JSON.parse(document.querySelector(selector).dataset.state).intercom.frames > 0,
      diagnostics, { timeout: 30000 });
    await ring.click();
    await page.waitForFunction(selector => JSON.parse(document.querySelector(selector).dataset.state).intercom?.doorOpen,
      diagnostics, { timeout: 30000 });
    assert.deepEqual(errors, []);
    await writeFile(join(output, 'browser.json'), JSON.stringify({ viewport, renderer: 'Edge / SwiftShader',
      current, archive, models, errors }, null, 2) + '\n');
    console.log(JSON.stringify({ current, archive }));
  } finally {
    await browser.close();
  }
}

verify().catch(error => { console.error(error); process.exitCode = 1; });
