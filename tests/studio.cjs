// node tests/studio.cjs /path/to/Studio/index.html
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
async function verify(browser,file){
  const p=await browser.newPage({offline:true,viewport:{width:1280,height:840}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const state=()=>p.evaluate(()=>stageView());
  const click=selector=>p.locator(selector).first().click();
  const key=k=>p.keyboard.press(k);
  await p.goto(pathToFileURL(path.resolve(file)).href);
  await p.waitForFunction(()=>window.reaFilm?.stage&&stageView().spatial,null,{timeout:65000});
  assert.equal((await state()).mode,'3d');
  const {n,length}=await p.evaluate(()=>{
    const music=document.querySelector('audio');
    if(!music.paused||music.currentTime!==0||!Number.isFinite(music.duration)
       ||Math.abs(music.duration-reaFilm.duration)>.12)throw Error('Stereo source or initial transport');
    return {n:reaFilm.tracks.length,length:reaFilm.duration};
  });
  assert.equal(await p.locator('.part').count(),n);
  await click('#forward10');
  assert(Math.abs(await p.evaluate(()=>document.querySelector('audio').currentTime)-Math.min(length,10))<.1);
  await click('#back10');
  await click('#controls');await click('#loop');
  assert(await p.evaluate(()=>document.querySelector('audio').loop));
  await click('#loop');
  if(await p.locator('#backing').isVisible()){
    await click('#backing');assert.equal(await p.getAttribute('#backing','aria-pressed'),'true');await click('#backing');
  }
  await p.locator('#level-0').fill('0');await click('#resetMix');
  assert.equal(await p.inputValue('#level-0'),'100');
  await click('.solo');assert((await state()).solo>=0);
  assert(await p.locator('#nameLayer').isHidden());
  await click('#unsolo');assert.equal((await state()).solo,-1);
  await key('n');await p.waitForSelector('#nameLayer button:visible');
  await click('#nameLayer button:visible');assert((await state()).solo>=0);
  await key('Escape');await key('n');
  await key('h');assert(await p.locator('#keysHelp').isVisible());await key('Escape');
  await key('1');assert.equal((await state()).mode,'wave');await key('2');
  await click('#controls');await click('#depth');assert.equal((await state()).mode,'2d');
  await key('2');assert.equal((await state()).mode,'3d');
  await click('#spatial');assert(!(await state()).spatial);
  await click('#spatial');await p.waitForFunction(()=>stageView().spatial);
  await click('#direct');await p.waitForFunction(()=>stageView().directing&&document.querySelector('audio').currentTime>.06);
  await key('Space');await key('w');assert(!(await state()).directing);
  await key('r');
  for(const [name,axis] of [['w','z'],['a','x'],['t','y'],['q','yaw']]){
    const old=(await state())[axis];await key(name);assert.notEqual((await state())[axis],old);await key('r');
  }
  await click('#tour');assert((await state()).tour);await key('Space');await key('r');
  const widths=process.env.REA_UI_MATRIX?[320,345,360,375,390,430,580,671,780,820,940,1024,1100,1180,1279,1280,1366,1440,1600,1920]:[320,390,1280];
  const issues=[];
  for(const width of widths){
    const height=width<=360?568:width<760?844:Math.round(width*.659);
    await p.setViewportSize({width,height});
    const result=await p.evaluate(async()=>{
      const el=s=>document.querySelector(s),rect=s=>el(s).getBoundingClientRect();
      const intersects=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
      const failures=[];
      el('#tracker').hidden=innerWidth<780; // Native windows are at least 780px wide.
      const note=(lang,issue)=>failures.push([innerWidth,lang,issue]);
      for(const lang of ['zh-Hans','zh-Hant','en','ja']){
        reaFilm.setLang(lang);
        for(const near of [0,.65]){
          reaFilm.stage.head(near,0);
          if(!el('h1').innerText.trim()||!el('hgroup p').innerText.trim()||Number(getComputedStyle(el('hgroup')).opacity)<.99)note(lang,'title');
          if(intersects(rect('hgroup'),rect('nav')))note(lang,'title + nav');
        }
        reaFilm.stage.head(0,0);
        const mid=s=>(rect(s).left+rect(s).right)/2;
        if(Math.abs(mid('#play')-mid('footer'))>=1||
           Math.abs(mid('#back10')+mid('#forward10')-2*mid('#play'))>=1)note(lang,'transport');
        for(const s of ['#direct','#tour']){
          const chip=rect(s),label=rect(s+' span');
          if(label.width&&(label.left<chip.left+3||label.right>chip.right-3||label.top<chip.top||label.bottom>chip.bottom||label.height>chip.height*.7))note(lang,s+' label');
          if(!label.width&&!el(s).getAttribute('title'))note(lang,s+' tooltip');
        }
        for(const [a,b] of [['.modes','#walkTools'],['footer','#walkTools'],['.modes','footer'],['.brand','nav']]){
          if(intersects(rect(a),rect(b)))note(lang,a+' + '+b);
        }
        if(rect('nav').right>innerWidth||rect('#walkTools').right>innerWidth)note(lang,'viewport');
      }
      return failures;
    });
    issues.push(...result);
  }
  assert.deepEqual(issues,[]);
  assert.deepEqual(errors,[]);
  console.log(n+' parts, '+widths.length+' widths × 4 locales, playback, solo, movement, director and stereo passed');
  await p.close();
}
(async()=>{
  const args=['--mute-audio','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'];
  const b=await chromium.launch({channel:'chrome',args}).catch(()=>chromium.launch({args}));
  try{for(const f of process.argv.slice(2))await verify(b,f)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
