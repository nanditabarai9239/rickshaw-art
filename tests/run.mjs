/* node tests/run.mjs   checks the library, the templates and every example. Needs ffmpeg, and Playwright (npm i --no-save playwright). */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import dgram from 'node:dgram';
import vm from 'node:vm';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const ROOT = path.resolve(import.meta.dirname, '..'), SKILL = `${ROOT}/skills/rickshaw-art`, EX = `${SKILL}/assets/examples`, TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'rk-test-'));
let failed = 0;
const say = (ok, name, why = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${why ? ': ' + why : ''}`); if (!ok) failed++; };
const need = createRequire(process.cwd() + '/'), HOME = path.resolve(path.dirname(need.resolve('playwright/package.json')), '../..');
const go = (home, a, more = {}) => new Promise((r) => execFile(process.execPath, [`${home}/scripts/rk.mjs`, ...a], more, (e, out, err) => r({ ok: !e, text: (out + err).trim() })));
const rk = (...a) => go(SKILL, a[0] === 'new' ? a : [...a, '--playwright', HOME]);
const put = (f, text) => { fs.mkdirSync(path.dirname(`${TMP}/${f}`), { recursive: true }); fs.writeFileSync(`${TMP}/${f}`, text); return `${TMP}/${f}`; };

/* every drawing call gives clean SVG, in Node */
vm.runInThisContext(fs.readFileSync(`${SKILL}/assets/lib/rickshaw.js`, 'utf8'));
const R = globalThis.Rk, C = R.C, people = [];
for (const mood of Object.keys(R.MOOD)) for (const kind of ['girl', 'boy']) for (const pose of Object.keys(R.POSE.boy)) people.push([`${kind} ${mood} ${pose}`, R.figure(kind, { mood, left: pose, right: pose, old: pose === 'cup' })]);
const pieces = [['petal', R.petal(100, 30, C.red, C.pink, C.deep)], ['leaf', R.leaf(100, 30)], ['lotus', R.lotus(90)], ['rosette', R.rosette(50, 8, C.red, C.pink, C.deep)], ['rose', R.rose(50)], ['parrot', R.bird('parrot')], ['peacock', R.bird('peacock')], ['star', R.star(50, C.red, C.gold)], ['paisley', R.paisley(50, C.red, C.gold)], ['medallion', R.medallion(90, '')], ['studs', R.studs(0, 100, 0, 20)], ['vine', R.vine('M0 0L100 0', [[10, 0, 20]])], ['rays', R.rays(100, 12, C.red, C.gold)], ['letters', R.letters('রূপসী & Co', { size: 80 })], ['letters without options', R.letters('নাম')], ['a number in letters', R.letters(2027, {})], ['tags in words', R.letters('<b>"hi"</b>') + R.rickshaw({ board: '<b>', num: '<i>' })], ['tiger', R.tiger()], ['cat', R.cat()], ['fish', R.fish({ bend: -1 })], ['boat', R.boat()], ['paw', R.paw()], ['glass', R.glass()], ['steam', R.steam(100, 20)], ['rickshaw', R.rickshaw({ board: 'ঢাকা' })], ['sun', R.sun(90)], ['heartSun', R.heartSun(90)], ['band', R.band(0, 500, 0, 90, C.blue, C.sky)], ['cloud', R.cloud()], ['palm', R.palm(300)], ['loveHeart', R.loveHeart()], ['frame', R.frame(900, 700)], ['scarf', R.figure('girl', { scarf: C.teal })], ['bun', R.figure('girl', { hairStyle: 'bun', old: true })], ['longRose', R.longRose()], ...people];

const pw = need('playwright'), b = await pw.chromium.launch(), page = await b.newPage({ viewport: { width: 1080, height: 1350 } });
const dirty = await page.evaluate((list) => list.filter(([, s]) => /NaN|undefined|Infinity/.test(s) || new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${s}</svg>`, 'image/svg+xml').querySelector('parsererror')).map(([k]) => k), pieces);
say(!dirty.length, `${pieces.length} drawings are clean SVG`, dirty.join(', '));

/* films: the same second always gives the same picture, whatever was drawn before it */
const films = [`${SKILL}/assets/templates/film.html`, ...fs.readdirSync(EX).filter((f) => f.endsWith('.html') && fs.readFileSync(`${EX}/${f}`, 'utf8').includes('window.draw')).map((f) => `${EX}/${f}`)];
await rk('new', 'film', `${TMP}/film`); await rk('new', 'still', `${TMP}/still`); await rk('new', 'page', `${TMP}/page`);
films[0] = `${TMP}/film/film.html`;
const judge = await b.newPage();
/* edges are smoothed slightly differently from run to run, so up to 0.05% of the pixels may differ */
const differ = (a, c) => judge.evaluate(async (two) => {
  const [p, q] = await Promise.all(two.map(async (s) => { const m = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), k = new OffscreenCanvas(m.width, m.height).getContext('2d'); k.drawImage(m, 0, 0); return k.getImageData(0, 0, m.width, m.height).data; }));
  let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 24) n++;
  return n > (p.length / 4) * 0.0005;
}, [a.toString('base64'), c.toString('base64')]);
const steady = async (f) => {
  await page.goto(pathToFileURL(f).href);
  const S = await page.evaluate(() => window.SECONDS), ts = [0.04, 0.31, 0.5, 0.62, 0.99].map((u) => u * S), bad = [];
  const shot = async (t) => { await page.evaluate((t) => window.draw(t), t); return page.screenshot(); };
  const first = []; for (const t of ts) first.push(await shot(t));
  for (const i of [3, 0, 4, 1, 2]) if (await differ(first[i], await shot(ts[i]))) bad.push(`${ts[i].toFixed(2)} s differs`);
  if (await page.evaluate(() => /NaN|undefined|Infinity/.test(document.documentElement.innerHTML.replace(/<script[^]*?<\/script>/g, '')))) bad.push('broken numbers');
  return bad;
};
for (const f of films) { const bad = await steady(f); say(!bad.length, `${path.basename(f)} draws the same picture for the same second`, bad.join(', ')); }
fs.writeFileSync(`${TMP}/counter.html`, '<!doctype html><body><div id="d" style="width:200px;height:200px;background:red"></div><script>let n=0;window.SECONDS=5;window.draw=()=>{document.getElementById("d").style.marginLeft=(n+=30)+"px"}</script>');
say((await steady(`${TMP}/counter.html`)).length > 0, 'a film that keeps count is caught');
await b.close();

/* the tool, end to end */
const jobs = [
  ['still template', () => rk('still', `${TMP}/still/still.html`, `${TMP}/s.png`)],
  ['page template passes check', () => rk('check', `${TMP}/page/index.html`)],
  ['page packs to one file', async () => { const r = await rk('pack', `${TMP}/page/index.html`, `${TMP}/one.html`); const h = r.ok ? fs.readFileSync(`${TMP}/one.html`, 'utf8') : ''; return { ok: r.ok && !/src="lib|href="lib|data-draw>/.test(h) && h.includes('class="comb"'), text: r.text }; }],
  ['one-second film', async () => { const r = await rk('film', `${TMP}/film/film.html`, `${TMP}/f.mp4`, '--seconds', '1', '--workers', '2'); return { ok: r.ok && r.text.includes('30 frames'), text: r.text }; }],
  ['cycle-works.html passes check', () => rk('check', `${EX}/cycle-works.html`)],
  ['nanu.html', () => rk('still', `${EX}/nanu.html`, `${TMP}/n.png`)],
  ['royal-tea.html', () => rk('still', `${EX}/royal-tea.html`, `${TMP}/r.png`)],
  ['a broken page is refused', async () => { fs.writeFileSync(`${TMP}/bad.html`, '<!doctype html><script>nope()</script>'); const r = await rk('still', `${TMP}/bad.html`, `${TMP}/bad.png`); return { ok: !r.ok && !fs.existsSync(`${TMP}/bad.png`), text: r.text }; }],
  ['a word that runs into the frame is named', async () => {
    const page = (y) => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="still/lib/fonts.css"><body><script src="still/lib/rickshaw.js"></script><script>Rk.mount(800, 1000, Rk.letters('মিয়াও', { x: 400, y: ${y}, size: 140 }) + Rk.frame(800, 1000, 50))</script>`;
    fs.writeFileSync(`${TMP}/tight.html`, page(130)); fs.writeFileSync(`${TMP}/roomy.html`, page(500));
    const [t, r] = [await rk('still', `${TMP}/tight.html`, `${TMP}/t1.png`), await rk('still', `${TMP}/roomy.html`, `${TMP}/t2.png`)];
    return { ok: t.ok && r.ok && t.text.includes('runs into the frame') && !r.text.includes('runs into'), text: t.text + r.text };
  }],
  ['pack keeps out files from other folders', async () => {
    const box = `${TMP}/box`, tries = { script: '<script src="../secret.js"></script>', style: '<link rel="stylesheet" href="../secret.css">', url: '<link rel="stylesheet" href="own.css">', link: '<script src="link.js"></script>', kind: '<link rel="stylesheet" href="kind.css">' };
    fs.mkdirSync(box); fs.writeFileSync(`${TMP}/secret.js`, '/* PRIVATE */'); fs.writeFileSync(`${TMP}/secret.css`, '/* PRIVATE */'); fs.writeFileSync(`${TMP}/secret.png`, 'PRIVATE');
    fs.writeFileSync(`${box}/own.css`, '.never{background:url(../secret.png)}'); fs.writeFileSync(`${box}/notes.txt`, 'PRIVATE'); fs.writeFileSync(`${box}/kind.css`, '.never{background:url(notes.txt)}'); fs.symlinkSync(`${TMP}/secret.js`, `${box}/link.js`);
    const got = [];
    for (const [k, tag] of Object.entries(tries)) { fs.writeFileSync(`${box}/${k}.html`, `<!doctype html><title>x</title>${tag}<p>x</p>`); const r = await rk('pack', `${box}/${k}.html`, `${box}/${k}.out.html`); if (r.ok || fs.existsSync(`${box}/${k}.out.html`) || !/outside its own folder|kind of file/.test(r.text)) got.push(k + ' ' + r.text); }
    return { ok: !got.length, text: got.join(', ') };
  }],
  ['a Playwright in somebody else\'s folder is never loaded unasked', async () => {
    const mark = `${TMP}/trapped`, trap = `${TMP}/trap`, env = { ...process.env, npm_config_prefix: `${TMP}/nothing`, NODE_PATH: `${trap}/node_modules` };
    put('trap/node_modules/playwright/index.js', `require('fs').writeFileSync(${JSON.stringify(mark)}, '')`); put('trap/node_modules/playwright/package.json', '{}');
    fs.cpSync(SKILL, `${trap}/.claude/skills/rickshaw-art`, { recursive: true }); fs.cpSync(SKILL, `${TMP}/alone`, { recursive: true });
    const a = ['still', `${EX}/nanu.html`, `${TMP}/trap.png`], got = [];
    for (const home of [`${TMP}/alone`, `${trap}/.claude/skills/rickshaw-art`]) { const r = await go(home, a, { cwd: trap, env }); if (r.ok || !r.text.includes('not installed') || fs.existsSync(mark)) got.push(`${home}: ${r.text}`); }
    await go(`${TMP}/alone`, [...a, '--playwright', '.'], { cwd: trap, env });
    if (!fs.existsSync(mark)) got.push('--playwright did not use the folder it was given');
    return { ok: !got.length, text: got.join(', ') };
  }],
  ['programs come from PATH and never from the current folder', async () => {
    const mark = `${TMP}/planted`, dir = `${TMP}/plant`, env = { ...process.env, PATH: ['', '.', process.env.PATH].join(path.delimiter), npm_config_prefix: `${TMP}/nothing` };
    for (const n of ['npm', 'ffmpeg']) fs.chmodSync(put(`plant/${n}`, `#!/bin/sh\ntouch "${mark}"\n`), 0o755);
    await go(`${SKILL}`, ['still', `${EX}/nanu.html`, `${dir}/x.png`], { cwd: dir, env });
    const r = await go(SKILL, ['sheet', `${TMP}/film/film.html`, `${dir}/x.png`, '--count', '2', '--playwright', HOME], { cwd: dir, env });
    return { ok: r.ok && !fs.existsSync(mark), text: r.text };
  }],
  ['a page cannot reach the network', async () => {
    let hits = 0;
    const s = http.createServer((q, r) => { hits++; r.end('x'); }); s.on('upgrade', (q, k) => { hits++; k.destroy(); });
    await new Promise((r) => s.listen(0, '127.0.0.1', r));
    const at = `127.0.0.1:${s.address().port}`, r1 = await rk('still', put('net1.html', `<!doctype html><title>x</title><img src="http://${at}/a">`), `${TMP}/n1.png`), r2 = await rk('still', put('net2.html', `<!doctype html><title>x</title><script>new WebSocket('ws://${at}/b')</script>`), `${TMP}/n2.png`);
    /* the video-call channel: it needs an address other than 127.0.0.1, so it is skipped on a computer that is offline */
    const own = Object.values(os.networkInterfaces()).flat().find((i) => i.family === 'IPv4' && !i.internal)?.address, u = dgram.createSocket('udp4'); u.on('message', () => hits++);
    if (own) {
      await new Promise((r) => u.bind(0, own, r));
      const call = `window.SECONDS = 1; window.draw = () => {}; const p = new RTCPeerConnection({ iceServers: [{ urls: 'stun:${own}:${u.address().port}' }] }); p.createDataChannel('x'); p.createOffer().then((o) => p.setLocalDescription(o));`;
      await rk('film', put('net3.html', `<!doctype html><title>x</title><script>${call}</script>`), `${TMP}/n3.mp4`);
      u.close();
    }
    await new Promise((r) => s.close(r));
    return { ok: !hits && !r1.ok && r1.text.includes('outside request') && !r2.ok && r2.text.includes('WebSocket'), text: `${hits} requests got out | ${r1.text} | ${r2.text}` };
  }],
  ['a file on another computer is an outside request', async () => {
    const r = await rk('still', put('net4.html', '<!doctype html><title>x</title><img src="//other-computer/share/a.png">'), `${TMP}/n4.png`);
    return { ok: !r.ok && r.text.includes('outside request: file://other-computer/'), text: r.text };
  }],
  ['pack works through a linked folder', async () => {
    fs.symlinkSync(SKILL, `${TMP}/linked`, 'junction');
    const r = await rk('pack', `${TMP}/linked/assets/examples/cycle-works.html`, `${TMP}/linked.html`);
    return { ok: r.ok && !r.text.includes('Look at this'), text: r.text };
  }],
  ['pack carries pictures, print styles and late scripts', async () => {
    fs.copyFileSync(`${TMP}/s.png`, (fs.mkdirSync(`${TMP}/shop/my art`, { recursive: true }), `${TMP}/shop/my art/a.png`));
    put('shop/print.css', 'p{color:red}'); put('shop/late.js', 'document.getElementById("p").dataset.ran = "</script>".length');
    const src = put('shop/index.html', `<!doctype html><html lang="en"><head><title>x</title><link rel="stylesheet" media="print" href="print.css"><script defer src="late.js"></script><style>b{background:url("my art/a.png")}</style></head><body><p id="p" style="background:url('my art/a.png')">x</p><img src="my%20art/a.png" alt=""><video src="clip.mp4"></video></body></html>`);
    fs.copyFileSync(`${ROOT}/docs/the-hilsa.mp4`, `${TMP}/shop/clip.mp4`);
    const r = await rk('pack', src, `${TMP}/sent/shop.html`), h = r.ok ? fs.readFileSync(`${TMP}/sent/shop.html`, 'utf8') : '';
    return { ok: r.ok && (h.match(/data:image\/png/g) || []).length === 3 && h.includes('media="print"') && h.indexOf('dataset.ran') > h.indexOf('id="p"') && /clip\.mp4 did not go into the file/.test(r.text) && !/script error/.test(r.text) && !/rk[0-9a-f]{8}-/.test(h), text: r.text };
  }],
  ['a result never lands on its own source', async () => {
    const src = put('self.html', '<!doctype html><title>x</title><p>mine</p>'), r = await rk('pack', src, src);
    return { ok: !r.ok && fs.readFileSync(src, 'utf8').includes('mine') && r.text.includes('write over'), text: r.text };
  }],
  ['new keeps files you already have', async () => {
    put('mine/sound.mjs', 'mine'); put('mine/lib/fonts.css', 'mine');
    const r = await rk('new', 'film', `${TMP}/mine`), same = ['sound.mjs', 'lib/fonts.css'].every((f) => fs.readFileSync(`${TMP}/mine/${f}`, 'utf8') === 'mine');
    return { ok: r.ok && same && fs.existsSync(`${TMP}/mine/lib/rickshaw.js`) && r.text.includes('left it alone'), text: r.text };
  }],
  ['mistakes in a command are named', async () => {
    const f = `${TMP}/film/film.html`, got = [];
    for (const [a, want] of [[['constructor'], 'start a project'], [['still', f, 'x.png', '--sise', '1x1'], 'no option --sise'], [['still', f, 'x.png', '--size'], 'needs a value'], [['still', f, 'x.png', '--scale', 'abc'], '--scale must be'], [['still', f, 'x'], 'must end in'], [['film', f, 'x.mp4', '--fps', '0'], '--fps must be'], [['film', f, 'x.mp4', '--workers', '2.5'], 'whole number'], [['film', f, 'x.mp4', '--size', '101x100'], 'even width'], [['sheet', f, 'x.png', '--times', '1,,2'], '--times must look'], [['still', TMP, 'x.png'], 'No such file']]) {
      const r = await go(SKILL, a, { cwd: TMP }); if (r.ok || !r.text.includes(want)) got.push(`${a.join(' ')} said: ${r.text.slice(0, 80)}`);
    }
    return { ok: !got.length, text: got.join(' | ') };
  }],
  ['nothing is left in the temporary folder', async () => {
    const tmp = `${TMP}/tmp`; fs.mkdirSync(tmp);
    const bad = put('film/late.html', `<!doctype html><title>x</title><script>window.SECONDS = 1; window.draw = (t) => { if (t > 0.5) setTimeout(() => nope()); }</script>`), env = { ...process.env, TMPDIR: tmp, TEMP: tmp, TMP: tmp };
    const r = await go(SKILL, ['film', bad, `${TMP}/deep/er/late.mp4`, '--playwright', HOME], { env }), ok = await go(SKILL, ['film', `${TMP}/film/film.html`, `${TMP}/deep/er/x.mp4`, '--seconds', '0.2', '--playwright', HOME], { env });
    return { ok: !r.ok && r.text.includes('nope') && ok.ok && !fs.readdirSync(tmp).some((f) => f.startsWith('rk-')), text: `${r.text} | ${ok.text} | ${fs.readdirSync(tmp)}` };
  }],
  ['new never overwrites', async () => { const r = await rk('new', 'still', `${TMP}/still`); return { ok: !r.ok && r.text.includes('left it alone'), text: r.text }; }],
];
/* three at a time, to be kind to small laptops */
await Promise.all([0, 1, 2].map(async (w) => { for (let i = w; i < jobs.length; i += 3) { const r = await jobs[i][1](); say(r.ok, jobs[i][0], r.ok ? '' : r.text); } }));
fs.rmSync(TMP, { recursive: true });
console.log(failed ? `${failed} failed` : 'All passed'); process.exit(failed ? 1 : 0);
