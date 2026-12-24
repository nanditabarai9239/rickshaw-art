#!/usr/bin/env node
/* rk.mjs: make and check rickshaw-art pictures, films and pages.
     node rk.mjs new still|film|page <folder>          start a project from a template
     node rk.mjs still <page.html> <out.png>  [--size 1200x1600] [--scale 2]
     node rk.mjs sheet <film.html> <out.png>  [--times 0,1.5,3 | --count 12] [--size 1080x1350]
     node rk.mjs film  <film.html> <out.mp4>  [--seconds 12] [--fps 30] [--audio film.wav] [--size 1080x1350] [--workers 3]
     node rk.mjs pack  <page.html> <out.html>          one file with the art drawn in and the fonts inside
     node rk.mjs check <page.html>                     errors, outside requests, cut text, sideways scroll
   Needs Node 18+, Playwright with Chromium, and ffmpeg for sheet and film.
   Playwright is taken from the global npm packages. To use a project's own copy, add  --playwright path/to/that/project */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execSync, spawnSync } from 'node:child_process';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, ...rest] = process.argv.slice(2);
const args = [],
  opt = {};
for (let i = 0; i < rest.length; i++) rest[i].startsWith('--') ? (opt[rest[i].slice(2)] = rest[++i]) : args.push(rest[i]);
const die = (m) => {
  console.error(m);
  process.exit(1);
};
const usage = () =>
  die(
    fs
      .readFileSync(fileURLToPath(import.meta.url), 'utf8')
      .split('*/')[0]
      .replace(/^#!.*\n\/\* /, ''),
  );
const size = (d) => {
  const m = /^(\d+)x(\d+)$/.exec(opt.size || d);
  if (!m) die(`--size must look like 1080x1350, not ${opt.size}`);
  return { width: +m[1], height: +m[2] };
};

async function browser() {
  /* Only a copy that belongs to this skill or to the whole computer is loaded. The folder you happen to be in may be
     someone else's, so a copy there is used only when --playwright names it. */
  const from = (base) => {
    try {
      return createRequire(path.resolve(base) + path.sep).resolve('playwright');
    } catch {}
  };
  const everywhere = () => {
    try {
      return from(execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
    } catch {
      console.error('Could not ask npm where its global packages are.');
    }
  };
  const found = opt.playwright ? from(opt.playwright) : from(SKILL) || everywhere();
  if (!found)
    die(
      opt.playwright
        ? `There is no Playwright in ${opt.playwright}`
        : 'Playwright is not installed. Run:  npm i -g playwright && playwright install chromium\nIf your own project already has it, add:  --playwright path/to/that/project',
    );
  const pw = createRequire(import.meta.url)(found);
  try {
    return await pw.chromium.launch();
  } catch (e) {
    try {
      return await pw.chromium.launch({ channel: 'chrome' });
    } catch {
      die('No browser to draw with. Run:  playwright install chromium\n' + e.message.split('\n')[0]);
    }
  }
}
/* opens a page and collects everything that went wrong on it */
async function open(b, file, viewport, scale = 1, extra = {}) {
  if (!fs.existsSync(file)) die(`No such file: ${file}`);
  const ctx = await b.newContext({ viewport, deviceScaleFactor: scale, ...extra }),
    p = await ctx.newPage(),
    bad = [];
  p.on('pageerror', (e) => bad.push('script error: ' + e.message));
  p.on('console', (m) => m.type() === 'error' && bad.push('console: ' + m.text()));
  p.on('requestfailed', (r) => bad.push('missing file: ' + r.url()));
  p.on('request', (r) => /^https?:/.test(r.url()) && bad.push('outside request: ' + r.url()));
  await p.goto(pathToFileURL(path.resolve(file)).href);
  await p.evaluate(async () => {
    await Promise.all([...document.fonts].map((f) => f.load().catch(() => {})));
    await document.fonts.ready;
  });
  return { p, bad };
}
const stop = (bad) => {
  if (bad.length) die('The page has problems, nothing was saved:\n  ' + [...new Set(bad)].join('\n  '));
};
const ffmpeg = (a) => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { encoding: 'utf8' });
  if (r.error) die('ffmpeg is not installed.');
  if (r.status) die(r.stderr);
  return r;
};
/* painted words that run into the frame or off the picture, measured on the ink of the letters */
const tightWords = (p) =>
  p.evaluate(() => {
    const art = document.getElementById('art'),
      pen = document.createElement('canvas').getContext('2d'),
      out = [];
    if (!art) return out;
    const box = (el, x0, y0, x1, y1) => {
      const m = el.getScreenCTM(),
        q = [
          [x0, y0],
          [x1, y0],
          [x0, y1],
          [x1, y1],
        ].map(([x, y]) => new DOMPoint(x, y).matrixTransform(m)),
        xs = q.map((d) => d.x),
        ys = q.map((d) => d.y);
      return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
    };
    const rooms = [...art.querySelectorAll('[data-frame]')].map((f) => {
      const g = f.getBBox(),
        b = +f.dataset.frame;
      return { ...box(f, g.x + b, g.y + b, g.x + g.width - b, g.y + g.height - b), name: 'the frame' };
    });
    const a = art.getBoundingClientRect();
    rooms.push({ l: a.left, r: a.right, t: a.top, b: a.bottom, name: 'the edge of the picture' });
    for (const w of art.querySelectorAll('[data-word]')) {
      const c = getComputedStyle(w),
        e = +w.dataset.word;
      pen.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
      pen.letterSpacing = c.letterSpacing === 'normal' ? '0px' : c.letterSpacing;
      const m = pen.measureText(w.textContent),
        g = w.getBBox(),
        y = +w.getAttribute('y'),
        k = box(w, g.x - e, y - m.actualBoundingBoxAscent - e, g.x + g.width + e, y + m.actualBoundingBoxDescent + e),
        cx = (k.l + k.r) / 2,
        cy = (k.t + k.b) / 2;
      for (const o of rooms) {
        if (cx < o.l || cx > o.r || cy < o.t || cy > o.b) continue;
        const side = [
          ['top', o.t - k.t],
          ['bottom', k.b - o.b],
          ['left', o.l - k.l],
          ['right', k.r - o.r],
        ].filter(([, d]) => d > 0.5);
        if (side.length) {
          out.push(`"${w.textContent}" runs into ${o.name} by ${side.map(([s, d]) => `${Math.ceil(d)} px at the ${s}`).join(', ')}`);
          break;
        }
      }
    }
    return out;
  });
const needsDraw = async (p) => {
  if (!(await p.evaluate(() => typeof window.draw === 'function'))) die('A film page must set window.draw = t => { ... } and take t in seconds.');
};
const length = async (p) =>
  +(
    opt.seconds ||
    (await p.evaluate(() => window.SECONDS || 0)) ||
    die('Say how long the film is: --seconds 12, or window.SECONDS = 12 in the page.')
  );

const run = {
  new() {
    const [kind, dir] = args,
      from = `${SKILL}/assets/templates/${kind}.html`;
    if (!dir || !fs.existsSync(from)) usage();
    const to = `${dir}/${kind === 'page' ? 'index' : kind}.html`;
    if (fs.existsSync(to)) die(`${to} already exists, so I left it alone.`);
    fs.mkdirSync(dir, { recursive: true });
    fs.cpSync(`${SKILL}/assets/lib`, `${dir}/lib`, { recursive: true });
    fs.copyFileSync(from, to);
    if (kind === 'film') fs.copyFileSync(`${SKILL}/assets/templates/sound.mjs`, `${dir}/sound.mjs`);
    console.log(`Ready: ${to}`);
  },
  async still() {
    const [file, out] = args;
    if (!out) usage();
    const b = await browser(),
      { p, bad } = await open(b, file, size('1200x1600'), +(opt.scale || 1));
    stop(bad);
    const tight = await tightWords(p),
      art = await p.$('#art');
    await (art || p).screenshot(art ? { path: out } : { path: out, fullPage: true });
    await b.close();
    console.log(`Saved ${out}`);
    for (const w of tight) console.log(`Look at this: ${w}`);
  },
  async sheet() {
    const [file, out] = args;
    if (!out) usage();
    const v = size('1080x1350'),
      b = await browser(),
      { p, bad } = await open(b, file, v);
    await needsDraw(p);
    const s = opt.times ? 0 : await length(p),
      k = +(opt.count || 12),
      times = opt.times ? opt.times.split(',').map(Number) : Array.from({ length: k }, (_, i) => ((i + 0.5) * s) / k);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rk-')),
      cols = Math.min(4, times.length),
      w = 480,
      h = Math.round((w * v.height) / v.width / 2) * 2;
    for (const [i, t] of times.entries()) {
      await p.evaluate((t) => window.draw(t), t);
      await p.screenshot({ path: `${dir}/${String(i).padStart(3, '0')}.png` });
    }
    await b.close();
    stop(bad);
    ffmpeg([
      '-i',
      `${dir}/%03d.png`,
      '-vf',
      `scale=${w}:${h},tile=${cols}x${Math.ceil(times.length / cols)}:padding=6`,
      '-frames:v',
      '1',
      '-update',
      '1',
      out,
    ]);
    fs.rmSync(dir, { recursive: true });
    console.log(`Saved ${out}\nLeft to right, top to bottom: ${times.map((t) => +t.toFixed(2) + 's').join(', ')}`);
  },
  async film() {
    const [file, out] = args;
    if (!out) usage();
    if (opt.audio && !fs.existsSync(opt.audio)) die(`No such file: ${opt.audio}`);
    const v = size('1080x1350'),
      fps = +(opt.fps || 30),
      b = await browser(),
      first = await open(b, file, v);
    await needsDraw(first.p);
    const total = Math.round((await length(first.p)) * fps),
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rk-')),
      k = Math.max(1, Math.min(+(opt.workers || 3), 6)),
      t0 = Date.now();
    const pages = [first, ...(await Promise.all(Array.from({ length: k - 1 }, () => open(b, file, v))))];
    await Promise.all(
      pages.map(async ({ p }, w) => {
        for (let i = w; i < total; i += k) {
          await p.evaluate((t) => window.draw(t), i / fps);
          await p.screenshot({ path: `${dir}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 96 });
        }
      }),
    );
    await b.close();
    stop(pages.flatMap((q) => q.bad));
    ffmpeg([
      '-framerate',
      String(fps),
      '-i',
      `${dir}/%05d.jpg`,
      ...(opt.audio ? ['-i', opt.audio, '-af', 'loudnorm=I=-15:TP=-1.5', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []),
      '-c:v',
      'libx264',
      '-crf',
      opt.crf || '18',
      '-preset',
      'medium',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      out,
    ]);
    fs.rmSync(dir, { recursive: true });
    console.log(
      `Saved ${out}: ${total} frames, ${(total / fps).toFixed(1)} s, ${v.width}x${v.height}, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, drawn in ${Math.round((Date.now() - t0) / 1000)} s`,
    );
    const jumps = findJumps(out, fps);
    console.log(
      jumps.length
        ? `Look at these moments, the picture jumps there: ${jumps.map((t) => t.toFixed(2) + 's').join(', ')}`
        : 'No sudden jumps between frames.',
    );
  },
  async pack() {
    const [file, out] = args;
    if (!out) usage();
    const b = await browser(),
      { p, bad } = await open(b, file, size('1280x800'));
    stop(bad);
    const dir = path.dirname(path.resolve(file));
    let html = await p.evaluate(() => {
      document.querySelectorAll('script[data-draw], script[src$="rickshaw.js"]').forEach((s) => s.remove());
      return '<!doctype html>\n' + document.documentElement.outerHTML;
    });
    await b.close();
    /* only files of the page's own folder or of this skill, and only the kinds a page needs, may end up in the packed file */
    const homes = [dir, SKILL].map((d) => fs.realpathSync(d) + path.sep);
    const mime = {
      '.ttf': 'font/ttf',
      '.woff2': 'font/woff2',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.svg': 'image/svg+xml',
    };
    const own = (from, u, kinds) => {
      const f = path.resolve(from, u);
      if (!fs.existsSync(f)) die(`The page asks for a file that is not there: ${u}`);
      const real = fs.realpathSync(f);
      if (!homes.some((h) => real.startsWith(h))) die(`The page asks for a file outside its own folder, so nothing was packed: ${u}`);
      if (!kinds.includes(path.extname(real).toLowerCase())) die(`The page asks for a kind of file that cannot be packed: ${u}`);
      return real;
    };
    const css = (f) =>
      fs.readFileSync(f, 'utf8').replace(/url\((['"]?)(?!data:|https?:|#)([^)'"]+)\1\)/g, (_, q, u) => {
        const g = own(path.dirname(f), u, Object.keys(mime));
        return `url(data:${mime[path.extname(g).toLowerCase()]};base64,${fs.readFileSync(g).toString('base64')})`;
      });
    html = html
      .replace(/<link\b[^>]*rel="?stylesheet"?[^>]*>/g, (m) => {
        const u = /href="?([^"\s>]+)/.exec(m)[1];
        return /^https?:/.test(u) ? m : `<style>${css(own(dir, u, ['.css']))}</style>`;
      })
      .replace(/<script\b([^>]*)\ssrc="([^"]+)"([^>]*)><\/script>/g, (m, a, u, z) =>
        /^https?:/.test(u)
          ? m
          : `<script${a}${z}>${fs.readFileSync(own(dir, u, ['.js', '.mjs']), 'utf8').replaceAll('</script', '<\\/script')}</script>`,
      );
    fs.writeFileSync(out, html);
    console.log(`Saved ${out}: ${(html.length / 1e6).toFixed(1)} MB in one file`);
  },
  async check() {
    const [file] = args;
    if (!file) usage();
    const b = await browser(),
      { p, bad } = await open(b, file, { width: 1280, height: 800 }),
      found = [];
    for (const w of [320, 390, 768, 1280, 1920]) {
      await p.setViewportSize({ width: w, height: 800 });
      await p.waitForTimeout(80);
      found.push(
        ...(await p.evaluate((w) => {
          const o = [],
            over = document.documentElement.scrollWidth - innerWidth;
          if (over > 1) o.push(`${w}px wide: the page scrolls sideways by ${over}px`);
          for (const e of document.querySelectorAll('h1,h2,h3,p,a,button,li')) {
            const r = e.getBoundingClientRect();
            if (r.width && (r.right > innerWidth + 1 || r.left < -1)) o.push(`${w}px wide: text is cut: "${e.textContent.trim().slice(0, 40)}"`);
          }
          return o;
        }, w)),
      );
    }
    found.push(
      ...(await p.evaluate(() => {
        const o = [],
          ids = {};
        document.querySelectorAll('svg text').forEach((t) => {
          const s = t.ownerSVGElement,
            v = s.viewBox.baseVal;
          if (!v || !v.width || t.closest('defs,clipPath')) return;
          const r = t.getBoundingClientRect(),
            q = s.getBoundingClientRect();
          if (r.width && (r.left < q.left - 1 || r.right > q.right + 1)) o.push(`painted words run off the picture: "${t.textContent}"`);
        });
        document.querySelectorAll('[id]').forEach((e) => (ids[e.id] = (ids[e.id] || 0) + 1));
        Object.entries(ids).forEach(([k, c]) => c > 1 && !/^fc[gb]$/.test(k) && o.push(`id "${k}" is used ${c} times`));
        document.querySelectorAll('svg').forEach((s) => {
          if (!s.getAttribute('aria-label') && s.getAttribute('aria-hidden') !== 'true')
            o.push('a picture has neither an aria-label nor aria-hidden="true"');
        });
        if (!document.title) o.push('the page has no title');
        return o;
      })),
    );
    const calm = await open(b, file, { width: 1280, height: 800 }, 1, { reducedMotion: 'reduce' });
    const moving = await calm.p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
    if (moving) found.push(`${moving} animations still run for people who ask for less motion`);
    await b.close();
    const all = [...new Set([...bad, ...found])];
    console.log(all.length ? all.join('\n') : 'Nothing wrong found.');
    process.exit(all.length ? 1 : 0);
  },
};
/* a cut or a glitch changes the picture far more than the frames around it do */
function findJumps(file, fps) {
  const r = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-vf', 'scale=216:-2,signalstats,metadata=print:key=lavfi.signalstats.YDIF:file=-', '-f', 'null', '-'],
    { encoding: 'utf8', maxBuffer: 1 << 27 },
  );
  const d = [...r.stdout.matchAll(/YDIF=([\d.]+)/g)].map((m) => +m[1]).slice(1),
    out = [];
  d.forEach((x, i) => {
    const near = d.slice(Math.max(0, i - 4), i + 5).sort((a, b) => a - b),
      mid = near[near.length >> 1];
    if (x > 3 && x > 2.5 * Math.max(mid, 0.4)) out.push((i + 1) / fps);
  });
  return out;
}
await (run[cmd] || usage)();
