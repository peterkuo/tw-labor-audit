import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const require = createRequire(import.meta.url);
const { messages, detectLanguage } = require('../locales.js');
const LaborEngine = require('../labor-engine.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('Class (A) TW regional UI supports zh-TW + en with safe fallback to en', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['en', 'zh-TW']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  }
  assert.equal(detectLanguage(['pl-PL', 'pt-BR']), 'en');
  assert.equal(detectLanguage(['zh-Hant-CN']), 'zh-TW');
  assert.equal(detectLanguage(['zh-TW']), 'zh-TW');
  assert.equal(detectLanguage([], 'fr-CA'), 'en');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.match(read('version.js').trim(), /^const RELEASE = 'v(?:\d{3}|[1-9]\d{3,})';$/);
  assert.ok(html.includes(read('version.js').trim()));
  const stripped = html
    .replace(/<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="directoryLink">[^<]*<\/a>/g, '')
    .replace(/<a id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"]*" target="_blank" rel="noopener noreferrer" data-text="feedback">[^<]*<\/a>/g, '');
  assert.doesNotMatch(stripped, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=en"/);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages['zh-TW'].checkUpdate,'檢查更新並安裝');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages['zh-TW'].fixedVersion, /即使連網也不會自動更新/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [false,true]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      trash:{disabled:!busy}, undo:{disabled:true}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : q==='dialog' ? {open:true} : null};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', count:busy ? 1 : 0,
      hasUnsavedWork:() => busy,
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names cover all 18 locales', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.equal(Object.keys(names).length, 18);
  validateDirectoryNames(names, 'tw-labor-audit');
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/tw-labor-audit/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/tw-labor-audit/');
    assert.equal(u.searchParams.get('t'),'tw-labor-audit');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///tw-labor-audit/index.html','http://localhost/tw-labor-audit/',
    'https://example.org/tw-labor-audit/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page,/src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker,/\.\/history\//);
  assert.doesNotMatch(read('offline.html'),/id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle','pastCurrent','pastHint','openPast','savePast','pastAll',
        'pastLoading','pastEmpty','pastUnavailable']) assert.ok(t[key]?.trim(),key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version,/^v\d{3,}$/);
  for (const {version,date,commit} of rows) {
    assert.match(version,/^v\d{3,}$/);
    assert.ok(!blocked.includes(version),version+' is blocked');
    assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit,/^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number>0 && number<previous);
    previous = number;
    const file = version+'.html';
    files.push(file);
    const html = read('history/'+file);
    assert.ok(html.includes("const RELEASE = '"+version+"';"));
    assert.match(html,/Content-Security-Policy.*default-src 'none'/);
    assert.match(html,/MIT License/);
    assert.doesNotMatch(html,/serviceWorker|goatcounter|indexedDB|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/localStorage\.\w+\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:tw-labor-audit:"+version+":' + "),file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(),files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html,version,license),/Content-Security-Policy/);
  assert.throws(()=>fixedHTML(html+'fetch(url)',version,license));
  assert.throws(()=>fixedHTML(html,version,''));
  assert.throws(()=>fixedHTML(html+'localStorage.clear()',version,license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('LaborEngine overtime calculations follow Taiwan LSA Art. 24 & 39', () => {
  // 36,000 monthly -> 150/hr
  const w2 = LaborEngine.calcOvertimeEntry({ payType: 'monthly', monthlyWage: 36000, dayType: 'weekday', hours: 2, multiplierMode: 'decimal' });
  assert.equal(w2.hourlyRate, 150);
  assert.equal(w2.totalPay, 402); // 150 * 1.34 * 2 = 402

  const w4Exact = LaborEngine.calcOvertimeEntry({ payType: 'monthly', monthlyWage: 36000, dayType: 'weekday', hours: 4, multiplierMode: 'exact' });
  assert.equal(w4Exact.totalPay, 900); // 150 * 4/3 * 2 (400) + 150 * 5/3 * 2 (500) = 900

  const r10 = LaborEngine.calcOvertimeEntry({ payType: 'monthly', monthlyWage: 36000, dayType: 'restday', hours: 10, multiplierMode: 'decimal' });
  // 2*1.34*150 (402) + 6*1.67*150 (1503) + 2*2.67*150 (801) = 2706
  assert.equal(r10.totalPay, 2706);

  // Holiday within 8h for monthly worker -> full +1 day (8 * 150 = 1200) even for 1 hour
  const h1 = LaborEngine.calcOvertimeEntry({ payType: 'monthly', monthlyWage: 36000, dayType: 'holiday', hours: 1, multiplierMode: 'decimal' });
  assert.equal(h1.totalPay, 1200);

  // Minimum wage check (2026: 29500 monthly, 196 hourly)
  assert.equal(LaborEngine.calcHourlyRate({ payType: 'monthly', monthlyWage: 29000 }).belowMinimum, true);
  assert.equal(LaborEngine.calcHourlyRate({ payType: 'monthly', monthlyWage: 29500 }).belowMinimum, false);
  assert.equal(LaborEngine.calcHourlyRate({ payType: 'hourly', hourlyWage: 195 }).belowMinimum, true);
  assert.equal(LaborEngine.calcHourlyRate({ payType: 'hourly', hourlyWage: 196 }).belowMinimum, false);
});

test('LaborEngine annual leave anniversary vs calendar comparison follows LSA Art. 38', () => {
  // 2024-01-01 to 2024-12-31 = exact 1y 0m 0d -> 6m (3d) + 1y (7d) = 10d statutory
  const leave1y = LaborEngine.calcAnnualLeaveAudit({
    payType: 'monthly', monthlyWage: 36000, startDate: '2024-01-01', endDate: '2024-12-31', usedDays: 3
  });
  assert.equal(leave1y.valid, true);
  assert.equal(leave1y.tenure.years, 1);
  assert.equal(leave1y.anniversaryTotalDays, 10);
  assert.equal(leave1y.unusedStatutoryDays, 7);
  assert.equal(leave1y.cashOutAmount, 8400); // 7 * 1200

  // 2023-07-01 hire -> 2023 cal = 0, 2024 cal = 3 + 3.5 = 6.5 (for full year 2024)
  const leaveJul = LaborEngine.calcAnnualLeaveAudit({
    payType: 'monthly', monthlyWage: 30000, startDate: '2023-07-01', endDate: '2024-12-31', usedDays: 0
  });
  assert.equal(leaveJul.calendarYears[0].days, 0);
  assert.ok(Math.abs(leaveJul.calendarYears[1].days - 6.5) < 0.05);

  // Final calendar year MUST clamp at effectiveEnd (never integrate past settlement date)
  const leavePartial = LaborEngine.calcAnnualLeaveAudit({
    payType: 'monthly', monthlyWage: 36000, startDate: '2024-03-15', endDate: '2027-01-01', usedDays: 7
  });
  const y2027 = leavePartial.calendarYears.find(r => r.year === 2027);
  assert.ok(y2027 && y2027.days < 1, `Expected partial 2027 < 1d, got ${y2027?.days}`);
  assert.ok(leavePartial.terminationTopUpDays > 0, 'Expected non-zero anniversary vs calendar gap');
});

test('LaborEngine new-system severance & notice period follow LPA Art. 12 & LSA Art. 16', () => {
  // 3y 6m at 42,000 -> base 1.75 months -> 73,500; statutory notice >=3y -> 30 days
  const sev = LaborEngine.calcSeveranceAudit({
    startDate: '2023-07-01', endDate: '2026-12-31', avgMonthlyWage: 42000, noticeDate: '2026-12-31'
  });
  assert.equal(sev.valid, true);
  assert.equal(sev.tenure.years, 3);
  assert.equal(sev.tenure.months, 6);
  assert.equal(sev.baseMonths, 1.75);
  assert.equal(sev.severancePay, 73500);
  assert.equal(sev.statutoryNoticeDays, 30);
  assert.equal(sev.shortNoticeDays, 30);
  assert.equal(sev.noticePay, 42000);

  // Max cap check (15 years -> capped at 6 months)
  const sevCap = LaborEngine.calcSeveranceAudit({
    startDate: '2010-01-01', endDate: '2024-12-31', avgMonthlyWage: 50000, noticeDate: '2024-12-01'
  });
  assert.equal(sevCap.baseMonths, 6);
  assert.equal(sevCap.capped, true);
  assert.equal(sevCap.severancePay, 300000);
  assert.equal(sevCap.shortNoticeDays, 0);
  assert.equal(sevCap.noticePay, 0);
});

test('annual source and review boundary', () => {
  const law = createRequire(import.meta.url)('../labor-engine.js');
  assert.equal(law.LAW_META.region, 'TW');
  assert.equal(law.LAW_META.effectiveFrom, '2026-01-01');
  assert.equal(law.LAW_META.effectiveTo, '2027-12-31');
  assert.equal(law.LAW_META.reviewDue, '2027-12-31');
  assert.equal(law.LAW_META.officialUrl, 'https://www.mol.gov.tw/1607/28162/28166/28180/99861/28184/29016/post');
  assert.equal(law.calcHourlyRate({ payType: 'monthly', monthlyWage: 29500, evaluationDate: '2026-12-31' }).belowMinimum, false);
  assert.equal(law.calcHourlyRate({ payType: 'monthly', monthlyWage: 29500, evaluationDate: '2027-01-01' }).belowMinimum, true);
  assert.equal(law.calcHourlyRate({ payType: 'monthly', monthlyWage: 30900, evaluationDate: '2027-01-01' }).belowMinimum, false);
  assert.equal(law.calcHourlyRate({ payType: 'hourly', hourlyWage: 204, evaluationDate: '2027-01-01' }).belowMinimum, true);
  assert.equal(law.calcHourlyRate({ payType: 'hourly', hourlyWage: 205, evaluationDate: '2027-01-01' }).belowMinimum, false);
  const dueAfter = new Date('2028-01-01T00:00:00');
  assert.equal(law.isLawReviewDue(new Date('2027-12-31T23:59:59')), false);
  assert.equal(law.isLawReviewDue(dueAfter), true);
  assert.equal(law.getMultipliers().mode, 'exact');
});

test('calculator-kit bundle matches LaborEngine and passes all independent oracles', () => {
  const CalculatorKit = require('../calc-kit.js');
  const descriptor = require('../calc-descriptor.js');
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  const engine = CalculatorKit.createCalculatorEngine(descriptor);
  assert.equal(descriptor.id, 'tw-labor-audit');
  assert.equal(descriptor.inputs.find(i => i.id === 'multiplierMode').default, 'exact');
  for (const oc of oracleDoc.cases) {
    const res = engine.evaluate(oc.input, oc.evaluationDate ? { evaluationDate: oc.evaluationDate } : {});
    assert.equal(res.actionsAllowed, true, oc.id + ' failed: ' + res.reason);
    for (const [k, want] of Object.entries(oc.expected)) {
      const got = typeof res.snapshot.outputs[k] === 'bigint' ? res.snapshot.outputs[k].toString() : res.snapshot.outputs[k];
      assert.deepEqual(got, want, `${oc.id}.${k}`);
    }
  }
});
