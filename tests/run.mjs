/* node tests/run.mjs   checks the library, the templates and every example. Needs Playwright (npm i -D playwright). */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const ROOT = path.resolve(import.meta.dirname, '..'), SKILL = `${ROOT}/skills/rickshaw-art`, EX = `${SKILL}/assets/examples`, TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'rk-test-'));
let failed = 0;
const say = (ok, name, why = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${why ? ': ' + why : ''}`); if (!ok) failed++; };
const rk = (...a) => new Promise((r) => execFile('node', [`${SKILL}/scripts/rk.mjs`, ...a], (e, out, err) => r({ ok: !e, text: (out + err).trim() })));

/* every drawing call gives clean SVG, in Node */
vm.runInThisContext(fs.readFileSync(`${SKILL}/assets/lib/rickshaw.js`, 'utf8'));
const R = globalThis.Rk, C = R.C, people = [];
for (const mood of Object.keys(R.MOOD)) for (const kind of ['girl', 'boy']) for (const pose of Object.keys(R.POSE.boy)) people.push([`${kind} ${mood} ${pose}`, R.figure(kind, { mood, left: pose, right: pose, old: pose === 'cup' })]);
const pieces = [['petal', R.petal(100, 30, C.red, C.pink, C.deep)], ['leaf', R.leaf(100, 30)], ['lotus', R.lotus(90)], ['rosette', R.rosette(50, 8, C.red, C.pink, C.deep)], ['rose', R.rose(50)], ['parrot', R.bird('parrot')], ['peacock', R.bird('peacock')], ['star', R.star(50, C.red, C.gold)], ['paisley', R.paisley(50, C.red, C.gold)], ['medallion', R.medallion(90, '')], ['studs', R.studs(0, 100, 0, 20)], ['vine', R.vine('M0 0L100 0', [[10, 0, 20]])], ['rays', R.rays(100, 12, C.red, C.gold)], ['letters', R.letters('রূপসী & Co', { size: 80 })], ['tiger', R.tiger()], ['cat', R.cat()], ['fish', R.fish({ bend: -1 })], ['boat', R.boat()], ['paw', R.paw()], ['glass', R.glass()], ['steam', R.steam(100, 20)], ['rickshaw', R.rickshaw({ board: 'ঢাকা' })], ['sun', R.sun(90)], ['heartSun', R.heartSun(90)], ['band', R.band(0, 500, 0, 90, C.blue, C.sky)], ['cloud', R.cloud()], ['palm', R.palm(300)], ['loveHeart', R.loveHeart()], ['frame', R.frame(900, 700)], ['scarf', R.figure('girl', { scarf: C.teal })], ['bun', R.figure('girl', { hairStyle: 'bun', old: true })], ['longRose', R.longRose()], ...people];

const pw = createRequire(process.cwd() + '/')('playwright'), b = await pw.chromium.launch(), page = await b.newPage({ viewport: { width: 1080, height: 1350 } });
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
  ['a Playwright in the current folder is never loaded unasked', async () => {
    const trap = `${TMP}/trap/node_modules/playwright`, mark = `${TMP}/trapped`, alone = `${TMP}/alone`, env = { ...process.env, npm_config_prefix: `${TMP}/nothing` };
    delete env.NODE_PATH;
    fs.mkdirSync(trap, { recursive: true }); fs.writeFileSync(`${trap}/index.js`, `require('fs').writeFileSync(${JSON.stringify(mark)}, '')`);
    fs.cpSync(SKILL, alone, { recursive: true });
    const go = (home, env, ...more) => new Promise((done) => execFile('node', [`${home}/scripts/rk.mjs`, 'still', `${EX}/nanu.html`, `${TMP}/trap.png`, ...more], { cwd: `${TMP}/trap`, env }, (e, out, err) => done({ ok: !e, text: (out + err).trim() })));
    const real = await go(SKILL, process.env), none = await go(alone, env), safe = !fs.existsSync(mark);
    await go(alone, env, '--playwright', '.');
    return { ok: real.ok && !none.ok && none.text.includes('not installed') && safe && fs.existsSync(mark), text: `${real.text} | ${none.text} | safe ${safe}` };
  }],
  ['new never overwrites', async () => { const r = await rk('new', 'still', `${TMP}/still`); return { ok: !r.ok && r.text.includes('left it alone'), text: r.text }; }],
];
/* three at a time, to be kind to small laptops */
await Promise.all([0, 1, 2].map(async (w) => { for (let i = w; i < jobs.length; i += 3) { const r = await jobs[i][1](); say(r.ok, jobs[i][0], r.ok ? '' : r.text); } }));
fs.rmSync(TMP, { recursive: true });
console.log(failed ? `${failed} failed` : 'All passed'); process.exit(failed ? 1 : 0);
