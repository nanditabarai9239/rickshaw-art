#!/usr/bin/env node
/* rk.mjs: make and check rickshaw-art pictures, films and pages.
     node rk.mjs new still|film|page <folder>          start a project from a template
     node rk.mjs still <page.html> <out.png>  [--size 1200x1600] [--scale 2]
     node rk.mjs sheet <film.html> <out.png>  [--times 0,1.5,3 | --count 12] [--size 1080x1350]
     node rk.mjs film  <film.html> <out.mp4>  [--seconds 12] [--fps 30] [--audio film.wav] [--size 1080x1350] [--workers 3] [--crf 18]
     node rk.mjs pack  <page.html> <out.html>          one file with the art drawn in and the fonts inside
     node rk.mjs check <page.html>                     errors, outside requests, cut text, sideways scroll
   Needs Node 18+, Playwright with Chromium, and ffmpeg for sheet and film.
   Playwright is taken from the global npm packages. To use a project's own copy, add  --playwright path/to/that/project
   Pages are drawn with the network switched off. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, ...rest] = process.argv.slice(2);
const die = (m) => {
  console.error(m);
  process.exit(1);
};
const OPTIONS = ['size', 'scale', 'times', 'count', 'seconds', 'fps', 'audio', 'workers', 'crf', 'playwright'];
const args = [],
  opt = {};
for (let i = 0; i < rest.length; i++) {
  if (!rest[i].startsWith('--')) {
    args.push(rest[i]);
    continue;
  }
  const name = rest[i].slice(2);
  if (!OPTIONS.includes(name)) die(`There is no option --${name}. There are: ${OPTIONS.map((o) => '--' + o).join(' ')}`);
  if (rest[i + 1] === undefined) die(`--${name} needs a value after it.`);
  opt[name] = rest[++i];
}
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
const num = (name, fallback, whole = false) => {
  const v = opt[name] === undefined ? fallback : Number(opt[name]);
  if (!(v > 0 && v < Infinity) || (whole && v % 1)) die(`--${name} must be a ${whole ? 'whole ' : ''}number above 0, not ${opt[name]}`);
  return v;
};
/* where a result goes: the right kind of file, in a folder that exists, and never on top of something it is made from */
const target = (out, kinds, ...sources) => {
  if (!kinds.includes(path.extname(out).toLowerCase())) die(`The result must end in ${kinds.join(' or ')}, not "${path.basename(out)}"`);
  const f = path.resolve(out),
    a = fs.statSync(f, { throwIfNoEntry: false });
  for (const s of sources) {
    const b = s && fs.statSync(s, { throwIfNoEntry: false });
    if (path.resolve(s || '') === f || (a && b && a.dev === b.dev && a.ino === b.ino))
      die(`That would write over ${s}. Give the result another name.`);
  }
  fs.mkdirSync(path.dirname(f), { recursive: true });
  return f;
};
/* working folders go away however the run ends */
const temps = [];
const temp = () => {
  temps.push(fs.mkdtempSync(path.join(os.tmpdir(), 'rk-')));
  return temps[temps.length - 1];
};
process.on('exit', () => temps.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));
process.on('SIGINT', () => process.exit(130));

/* The full path of a program, looked up only in the folders on PATH. Given a bare name, Windows would also try the folder you
   are in, which may hold somebody else's files. */
const program = (name) => {
  for (const d of (process.env.PATH || '').split(path.delimiter).map((d) => d.replace(/^"|"$/g, ''))) {
    if (!path.isAbsolute(d)) continue;
    const f = path.join(d, process.platform === 'win32' ? name + '.exe' : name);
    try {
      fs.accessSync(f, fs.constants.X_OK);
      if (fs.statSync(f).isFile()) return f;
    } catch {}
  }
};
/* npm's folder of global packages. npm is run by its own path and from node's folder, for the same reason. */
const globalPackages = () => {
  const home = path.dirname(process.execPath),
    cli = ['node_modules', '../lib/node_modules'].map((d) => path.join(home, d, 'npm/bin/npm-cli.js')).find((f) => fs.existsSync(f)),
    npm = cli ? process.execPath : process.platform !== 'win32' && program('npm');
  if (!npm) return;
  const r = spawnSync(npm, [...(cli ? [cli] : []), 'root', '-g'], { cwd: home, encoding: 'utf8' }),
    dir = (r.stdout || '').trim();
  if (path.isAbsolute(dir)) return dir;
};

async function browser(file) {
  if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) die(`No such file: ${file}`);
  /* Only this skill's own copy or the global one is loaded, by its exact path. A normal lookup would also search every folder
     above, and those may be someone else's project. */
  const copy = (packages) => {
    const f = packages && path.join(packages, 'playwright');
    return f && fs.existsSync(path.join(f, 'package.json')) ? f : undefined;
  };
  const found = opt.playwright
    ? copy(path.resolve(opt.playwright, 'node_modules'))
    : copy(path.join(SKILL, 'node_modules')) || copy(globalPackages());
  if (!found)
    die(
      opt.playwright
        ? `There is no node_modules/playwright in ${opt.playwright}`
        : 'Playwright is not installed. Run:  npm i -g playwright && playwright install chromium\nIf one of your projects already has it, add:  --playwright path/to/that/project',
    );
  const pw = createRequire(import.meta.url)(found);
  /* Every request is sent to a closed door on this computer, so a page cannot reach the internet or the local network. Video
     calls go round a proxy unless they are told not to. */
  const shut = {
    proxy: { server: 'http://127.0.0.1:9', bypass: '<-loopback>' },
    args: ['--force-webrtc-ip-handling-policy=disable_non_proxied_udp'],
  };
  try {
    return await pw.chromium.launch(shut);
  } catch (e) {
    try {
      return await pw.chromium.launch({ ...shut, channel: 'chrome' });
    } catch {
      die('No browser to draw with. Run:  playwright install chromium\n' + e.message.split('\n')[0]);
    }
  }
}
/* opens a page and collects everything that went wrong on it */
async function open(b, file, viewport, scale = 1, extra = {}) {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: scale, ...extra }),
    p = await ctx.newPage(),
    bad = [];
  p.on('pageerror', (e) => bad.push('script error: ' + e.message));
  p.on('console', (m) => m.type() === 'error' && bad.push('console: ' + m.text()));
  /* file://name/... is a file on another computer. Windows would log in to that computer to fetch it. */
  const outside = (u) => /^https?:/.test(u) || (/^file:/.test(u) && new URL(u).host !== '');
  await ctx.route(
    (u) => outside(u.href),
    (r) => r.abort(),
  );
  p.on('request', (r) => outside(r.url()) && bad.push('outside request: ' + r.url()));
  /* the browser also gives up on files that are there, such as a video it has seen enough of */
  p.on('requestfailed', (r) => {
    const u = r.url();
    if (/^file:/.test(u) && !outside(u) && !fs.existsSync(fileURLToPath(u))) bad.push('missing file: ' + u);
  });
  p.on('websocket', (w) => bad.push('outside request: ' + w.url()));
  await p.goto(pathToFileURL(path.resolve(file)).href);
  await p.evaluate(async () => {
    await Promise.all([...document.fonts].map((f) => f.load().catch(() => {})));
    await document.fonts.ready;
  });
  /* reports of a blocked connection arrive a moment after the page is ready */
  await p.waitForTimeout(150);
  return { p, bad };
}
const stop = (bad) => {
  if (bad.length) die('The page has problems, nothing was saved:\n  ' + [...new Set(bad)].join('\n  '));
};
const needsFfmpeg = () => program('ffmpeg') || die('ffmpeg is not installed, or its folder is not on PATH.');
const ffmpeg = (a) => {
  const r = spawnSync(needsFfmpeg(), ['-v', 'error', '-y', ...a], { encoding: 'utf8', maxBuffer: 1 << 27 });
  if (r.error || r.status !== 0) die(r.stderr || `ffmpeg stopped: ${r.error?.message || r.signal}`);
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
const length = async (p) => {
  const s = opt.seconds === undefined ? Number(await p.evaluate(() => window.SECONDS)) : num('seconds');
  return s > 0 && s < Infinity ? s : die('Say how long the film is: --seconds 12, or window.SECONDS = 12 in the page.');
};

const run = {
  new() {
    const [kind, dir] = args,
      name = { still: 'still.html', film: 'film.html', page: 'index.html' }[kind];
    if (!dir || !['still', 'film', 'page'].includes(kind)) usage();
    if (fs.existsSync(`${dir}/${name}`)) die(`${dir}/${name} already exists, so I left it alone.`);
    fs.mkdirSync(dir, { recursive: true });
    const kept = [];
    const put = (from, to) => {
      if (fs.statSync(from).isDirectory()) {
        fs.mkdirSync(`${dir}/${to}`, { recursive: true });
        for (const f of fs.readdirSync(from)) put(`${from}/${f}`, `${to}/${f}`);
      } else if (!fs.existsSync(`${dir}/${to}`)) fs.copyFileSync(from, `${dir}/${to}`);
      else if (!fs.readFileSync(from).equals(fs.readFileSync(`${dir}/${to}`))) kept.push(to);
    };
    put(`${SKILL}/assets/lib`, 'lib');
    put(`${SKILL}/assets/templates/${kind}.html`, name);
    if (kind === 'film') put(`${SKILL}/assets/templates/sound.mjs`, 'sound.mjs');
    console.log(`Ready: ${dir}/${name}`);
    if (kept.length) console.log(`Look at this: you already had a different ${kept.join(', ')}, and I left it alone.`);
  },
  async still() {
    const [file, out] = args;
    if (!out) usage();
    const to = target(out, ['.png', '.jpg', '.jpeg'], file),
      scale = num('scale', 1),
      b = await browser(file),
      { p, bad } = await open(b, file, size('1200x1600'), scale);
    stop(bad);
    const tight = await tightWords(p),
      art = await p.$('#art');
    await (art || p).screenshot(art ? { path: to } : { path: to, fullPage: true });
    await b.close();
    console.log(`Saved ${out}`);
    for (const w of tight) console.log(`Look at this: ${w}`);
  },
  async sheet() {
    const [file, out] = args;
    if (!out) usage();
    const v = size('1080x1350'),
      to = target(out, ['.png', '.jpg', '.jpeg'], file),
      k = num('count', 12, true);
    needsFfmpeg();
    const asked = opt.times?.split(',').map((t) => (t.trim() ? Number(t) : NaN));
    if (asked?.some((t) => !(t >= 0 && t < Infinity))) die(`--times must look like 0,1.5,3 and not ${opt.times}`);
    const b = await browser(file),
      { p, bad } = await open(b, file, v);
    stop(bad);
    await needsDraw(p);
    const s = asked ? 0 : await length(p),
      times = asked || Array.from({ length: k }, (_, i) => ((i + 0.5) * s) / k);
    const dir = temp(),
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
      to,
    ]);
    console.log(`Saved ${out}\nLeft to right, top to bottom: ${times.map((t) => +t.toFixed(2) + 's').join(', ')}`);
  },
  async film() {
    const [file, out] = args;
    if (!out) usage();
    if (opt.audio && !fs.existsSync(opt.audio)) die(`No such file: ${opt.audio}`);
    if (opt.crf && !(/^\d+$/.test(opt.crf) && +opt.crf <= 51)) die(`--crf must be a whole number from 0 (best) to 51, not ${opt.crf}`);
    const v = size('1080x1350');
    if (v.width % 2 || v.height % 2) die(`A film needs an even width and height, not ${opt.size}`);
    const to = target(out, ['.mp4', '.mov', '.mkv'], file, opt.audio),
      fps = num('fps', 30),
      k = Math.min(num('workers', 3, true), 6);
    needsFfmpeg();
    const b = await browser(file),
      first = await open(b, file, v);
    stop(first.bad);
    await needsDraw(first.p);
    const total = Math.max(1, Math.round((await length(first.p)) * fps)),
      dir = temp(),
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
      ...(opt.audio
        ? ['-i', path.resolve(opt.audio), '-af', 'loudnorm=I=-15:TP=-1.5', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest']
        : []),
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
      to,
    ]);
    console.log(
      `Saved ${out}: ${total} frames, ${(total / fps).toFixed(1)} s, ${v.width}x${v.height}, ${(fs.statSync(to).size / 1e6).toFixed(1)} MB, drawn in ${Math.round((Date.now() - t0) / 1000)} s`,
    );
    const jumps = findJumps(to, fps);
    console.log(
      jumps.length
        ? `Look at these moments, the picture jumps there: ${jumps.map((t) => t.toFixed(2) + 's').join(', ')}`
        : 'No sudden jumps between frames.',
    );
  },
  async pack() {
    const [file, out] = args;
    if (!out) usage();
    const to = target(out, ['.html', '.htm'], file),
      view = size('1280x800'),
      b = await browser(file),
      { p, bad } = await open(b, file, view);
    stop(bad);
    const dir = fs.realpathSync(path.dirname(path.resolve(file))),
      mark = `rk${randomUUID()}`;
    /* the browser finds what the page uses and leaves a numbered mark in each place. The files are filled in below. */
    const { html, parts, left } = await p.evaluate((mark) => {
      const parts = [],
        hold = (kind, text) => `${mark}_${parts.push({ kind, text }) - 1}_`,
        near = (u) => u && !/^\s*(https?:|data:|blob:|about:|#)/i.test(u),
        all = (q) => [...document.querySelectorAll(q)];
      all('script[data-draw], script[src$="rickshaw.js"]').forEach((e) => e.remove());
      for (const e of all('style')) if (/url\(|@import/i.test(e.textContent)) e.textContent = hold('style', e.textContent);
      for (const e of all('[style*="url("]')) e.setAttribute('style', hold('attribute', e.getAttribute('style')));
      for (const e of all('link[rel~="stylesheet"][href]')) {
        if (!near(e.getAttribute('href'))) continue;
        const s = document.createElement('style');
        if (e.media) s.media = e.media;
        s.textContent = hold('css', e.getAttribute('href'));
        e.replaceWith(s);
      }
      for (const e of all('script[src]')) {
        if (!near(e.getAttribute('src'))) continue;
        const late = e.defer && e.type !== 'module';
        e.textContent = hold('js', e.getAttribute('src'));
        for (const a of ['src', 'defer', 'async']) e.removeAttribute(a);
        /* a deferred script waits for the whole page, so inside the file it belongs at the end */
        if (late) document.body.append(e);
      }
      for (const [q, a] of [
        ['img[src]', 'src'],
        ['link[rel~="icon"][href]', 'href'],
        ['image[href]', 'href'],
      ])
        for (const e of all(q)) if (near(e.getAttribute(a))) e.setAttribute(a, hold('picture', e.getAttribute(a)));
      const left = [];
      for (const a of ['srcset', 'poster', 'src', 'data'])
        for (const e of all(`img[${a}],source[${a}],video[${a}],audio[${a}],track[${a}],iframe[${a}],embed[${a}],object[${a}]`)) {
          const u = e.getAttribute(a);
          if (near(u) && !u.startsWith(mark)) left.push(u);
        }
      return { html: '<!doctype html>\n' + document.documentElement.outerHTML, parts, left };
    }, mark);
    /* only files of the page's own folder or of this skill, and only the kinds a page needs, may end up in the packed file */
    const homes = [dir, fs.realpathSync(SKILL)].map((d) => path.join(d, path.sep)),
      inside = (f) => homes.some((h) => f.startsWith(h));
    const mime = {
      '.ttf': 'font/ttf',
      '.otf': 'font/otf',
      '.woff': 'font/woff',
      '.woff2': 'font/woff2',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
      '.ico': 'image/x-icon',
    };
    const own = (from, u, kinds) => {
      let f = u.trim().split(/[?#]/)[0];
      try {
        f = decodeURIComponent(f);
      } catch {}
      f = path.resolve(from, f);
      /* judged by its name before the disk is touched, and again after links are followed */
      const no = () => die(`The page asks for a file outside its own folder, so nothing was packed: ${u}`);
      if (!inside(f)) no();
      if (!fs.existsSync(f)) die(`The page asks for a file that is not there: ${u}`);
      const real = fs.realpathSync(f);
      if (!inside(real)) no();
      if (!kinds.includes(path.extname(real).toLowerCase())) die(`The page asks for a kind of file that cannot be packed: ${u}`);
      return f;
    };
    const data = (from, u) => {
      const f = own(from, u, Object.keys(mime));
      return `data:${mime[path.extname(f).toLowerCase()] || mime[path.extname(fs.realpathSync(f)).toLowerCase()]};base64,${fs.readFileSync(f).toString('base64')}`;
    };
    const css = (text, from) => {
      const more = /@import\s+(?:url\()?\s*['"]?(?!https?:)([^'")\s;]+)/i.exec(text);
      if (more) die(`@import cannot be packed. Link ${more[1]} from the page instead.`);
      return text
        .replace(/url\(\s*(['"]?)(?!data:|https?:|#)([^)'"]+)\1\s*\)/gi, (_, q, u) => `url(${data(from, u)})`)
        .replace(/<\/style/gi, '<\\/style');
    };
    const fill = {
      style: (t) => css(t, dir),
      attribute: (t) => css(t, dir).replace(/&/g, '&amp;').replace(/"/g, '&quot;'),
      css: (u) => {
        const f = own(dir, u, ['.css']);
        return css(fs.readFileSync(f, 'utf8'), path.dirname(f));
      },
      js: (u) => fs.readFileSync(own(dir, u, ['.js', '.mjs']), 'utf8').replace(/<\/script/gi, '<\\/script'),
      picture: (u) => data(dir, u),
    };
    const done = html.replace(new RegExp(`${mark}_(\\d+)_`, 'g'), (_, i) => fill[parts[i].kind](parts[i].text));
    /* open the result in an empty folder, the way the person who receives it will */
    const alone = path.join(temp(), 'page.html');
    fs.writeFileSync(alone, done);
    const again = await open(b, alone, view);
    await b.close();
    fs.writeFileSync(to, done);
    console.log(`Saved ${out}: ${(done.length / 1e6).toFixed(1)} MB in one file`);
    for (const u of new Set(left)) console.log(`Look at this: ${u} did not go into the file, so it must travel with it`);
    for (const m of new Set(again.bad)) console.log(`Look at this: opened on its own, the page has a problem: ${m}`);
  },
  async check() {
    const [file] = args;
    if (!file) usage();
    const b = await browser(file),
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
  const r = ffmpeg(['-i', file, '-vf', 'scale=216:-2,signalstats,metadata=print:key=lavfi.signalstats.YDIF:file=-', '-f', 'null', '-']);
  const d = [...r.stdout.matchAll(/YDIF=([\d.]+)/g)].map((m) => +m[1]).slice(1),
    out = [];
  d.forEach((x, i) => {
    const near = d.slice(Math.max(0, i - 4), i + 5).sort((a, b) => a - b),
      mid = near[near.length >> 1];
    if (x > 3 && x > 2.5 * Math.max(mid, 0.4)) out.push((i + 1) / fps);
  });
  return out;
}
try {
  await (Object.hasOwn(run, cmd || '') ? run[cmd] : usage)();
} catch (e) {
  die(e.message.split('\n')[0]);
}
