// Run on the offline fixtures built by tests/test_layout.py with Playwright installed.
'use strict';
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

async function verify(browser, file) {
  const page = await browser.newPage({offline:true, viewport:{width:1440, height:900}});
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  await page.goto(pathToFileURL(file).href);
  await page.waitForSelector('body.three .tag:visible');
  const {tracks,channels,duration} = await page.locator('#meta').evaluate(el => JSON.parse(el.textContent));
  const n = tracks.length;
  const smoke = await page.evaluate(async () => JSON.parse(await window.reaSmoke()));
  assert.ok(smoke.ok && smoke.three && smoke.synchronized && smoke.reconnectSimulation);
  assert.equal(smoke.seconds.length, channels.length);
  assert.ok(smoke.seconds.every(s => Math.abs(s-duration) < .001));
  assert.ok(smoke.rightMinusLeftDb[0] < 0 && smoke.rightMinusLeftDb[1] > 0);
  await page.keyboard.press('n');
  assert.equal(await page.locator('.tag:visible').count(), 0);
  await page.click('#showNames');
  await page.click('#mixer');
  assert.equal(await page.locator('.family').count(), n > 6 ? new Set(tracks.map(t=>t.family)).size : 0);
  // The DOM order of families can differ from the input and playback order.
  const rows = await page.locator('#contents .row').evaluateAll(rows => rows.map(row => {
    const i = Number(row.dataset.index), slider = row.querySelector('input'), solo = row.querySelector('button');
    const tags = document.querySelectorAll('.tag');
    slider.value = '0';
    slider.dispatchEvent(new Event('input'));
    const muted = tags[i].classList.contains('dim') && document.querySelectorAll('.tag.dim').length === 1;
    slider.value = '1';
    slider.dispatchEvent(new Event('input'));
    solo.click();
    const selected = tags[i].classList.contains('solo') && document.querySelectorAll('.tag.solo').length === 1
      && document.querySelector('#contents .row [aria-pressed=true]') === solo;
    solo.click();
    return {i, name:row.querySelector('label').textContent, muted, selected};
  }));
  assert.deepEqual(rows.sort((a,b)=>a.i-b.i), tracks.map((t,i)=>({i,name:t.name,muted:true,selected:true})));
  await page.keyboard.press('Escape');
  for (const [width,height] of [[1440,900],[390,844],[320,568]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter(a => a.effect?.target?.matches('.tag')).map(a => a.finished.catch(() => {}))));
    const labels = await page.locator('.tag:visible').evaluateAll(tags => tags.map(t=>t.getBoundingClientRect().toJSON()));
    assert.equal(labels.length, n, width+'px labels');
    for (const [i,a] of labels.entries()) {
      assert.ok(a.left >= 0 && a.right <= width && a.top >= 0 && a.bottom <= height);
      for (const b of labels.slice(i+1)) {
        assert.ok(a.right<=b.left || b.right<=a.left || a.bottom<=b.top || b.bottom<=a.top, 'labels overlap');
      }
    }
  }
  await page.click('#view');
  assert.equal(await page.locator('#stage .source').count(), n);
  assert.deepEqual(errors, []);
  console.log(n+' parts passed offline browser checks');
}

(async () => {
  const args = ['--mute-audio','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args}));
  try { await verify(browser, process.argv[2]); } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
