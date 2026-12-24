/* node build.mjs writes bakery.html: the library runs in Node here, so the page ships with its art already drawn. */
import fs from 'node:fs'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url))); vm.runInThisContext(fs.readFileSync('../../lib/rickshaw.js','utf8'));
const { C, at, rot, n } = Rk;
const svg = (w,h,s,cls,label,extra='') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true" focusable="false"'} ${extra}>${s}</svg>`;
/* breads */
const disc = r => Rk.sym([0,-r],[[r*.552,-r,r,-r*.552,r,0],[r,r*.552,r*.552,r,0,r]],40);
function bakarkhani(r){ const d=disc(r), i=disc(r*.7); let s=Rk.scallopEdge(d,30,r*.09,['#c9772b'])+Rk.fillp(d.d,'#e09a45')+Rk.comb(d,{to:[0,0],step:1.4,depth:.42,fill:'#fbd58b',seed:4})+Rk.fillp(i.d,'#f0b45c')+Rk.comb(i,{to:[0,0],step:2,depth:.35,fill:'#b8631f',seed:8});
  [-1,0,1].forEach(k=>s+=Rk.fillp(Rk.taper(k*r*.3,-r*.42,k*r*.3,r*.42,r*.1),'#7a3a12')+Rk.line(`M${n(k*r*.3-r*.07)} ${n(-r*.2)}L${n(k*r*.3-r*.07)} ${n(r*.2)}`,C.cream,r*.025)); const q=Rk.rnd(9); for(let j=0;j<22;j++){const a=q()*6.28,u=r*(.45+.42*q()); s+=rot(`<ellipse rx="${n(r*.022)}" ry="${n(r*.045)}" fill="${C.cream}"/>`,q()*180,Math.cos(a)*u,Math.sin(a)*u);} return s; }
function bun(){ const t=Rk.shape([-92,18],[[-96,-62,-46,-88,0,-88],[46,-88,96,-62,92,18],[40,34,-40,34,-92,18]],26), b=Rk.shape([-88,40],[[-40,58,40,58,88,40],[92,76,60,84,0,84],[-60,84,-92,76,-88,40]],20);
  let s=Rk.fillp(b.d,'#d98a35')+Rk.comb(b,{to:[0,46],from:.34,until:1,step:1.6,depth:.4,fill:'#a4511a',seed:3})+`<path d="M-96 16Q0 44 96 16L100 40Q80 58 62 46Q46 72 26 52Q0 66 -30 50Q-60 66 -100 40Z" fill="${C.lemon}" stroke="${C.gold}" stroke-width="4"/>`+Rk.fillp(t.d,'#d57a28')+Rk.comb(t,{to:[0,20],from:0,until:.68,step:1.5,depth:.5,fill:'#f9c877',seed:5})+Rk.comb(t,{to:[0,-60],from:.7,until:1,step:1.6,depth:.3,fill:'#8d3f14',seed:6}); const q=Rk.rnd(5); for(let i=0;i<16;i++) s+=rot(`<ellipse rx="3" ry="6" fill="${C.cream}"/>`,q()*180,(q()-.5)*110,-22-q()*46); return s; }
function toast(){ const one=()=>{const t=Rk.shape([-46,70],[[-50,20,-50,-10,-44,-24],[-74,-70,-30,-84,0,-74],[30,-84,74,-70,44,-24],[50,-10,50,20,46,70],[16,76,-16,76,-46,70]],16);return Rk.fillp(t.d,'#b8631f')+`<g transform="scale(.84)">${Rk.fillp(t.d,'#f0b45c')}${Rk.comb(t,{to:[0,0],step:1.5,depth:.42,fill:'#fbe0a4',seed:4})}</g>`;}; return at(rot(one(),-20),-46,8)+at(rot(one(),16),44,4)+at(one(),0,10); }
const med = (r,face,o) => Rk.medallion(r,face,o);
/* hero plate */
let hero=''; const h=Rk.heart(212);
const sprig=Rk.vine('M20 398C210 372 380 420 590 394',[[90,390,-40],[170,386,140],[350,400,-30],[430,404,150],[520,400,-20]]);
hero+=sprig+`<g transform="translate(1640 0) scale(-1 1)">${sprig}</g>`;
hero+=at(Rk.scallopEdge(h,54,17,[C.cream])+Rk.fillp(h.d,C.red)+Rk.comb(h,{to:[0,0],step:1.2,depth:.27,fill:C.lemon,seed:3}),820,248);
hero+=at(Rk.bird('parrot'),134,86,1.22)+at(Rk.bird('parrot'),1506,86,1.22,true);
hero+=at(Rk.rose(44,{base:C.pink,tip:C.cream}),52,404)+at(Rk.rose(44,{base:C.pink,tip:C.cream}),1588,404)+at(Rk.lotus(74),820,466);
hero+=Rk.letters('টিয়া',{x:820,y:214,size:150,font:'RkAtma',top:C.cream,bot:C.lemon,edge:C.ink,shade:C.deep,ew:.05,hi:'#fff'})+Rk.letters('বেকারি',{x:820,y:338,size:132,font:'RkAtma',top:C.cream,bot:C.lemon,edge:C.ink,shade:C.deep,ew:.05,hi:'#fff'});
const edgeComb=(w,hh,col,step=1,seed=5,k=130)=>Rk.comb({pts:Array.from({length:k},(_,j)=>[j*w/(k-1),hh])},{to:m=>[m[0]+hh*.12,0],until:.995,step,depth:.95,fill:col,seed});
const hood=(()=>{let s='';const p=[];for(let i=0;i<=72;i++){const t=i/72;p.push([t*1440,130-112*Math.sin(Math.PI*t)]);}s+=`<path d="M0 130${p.map(q=>`L${n(q[0])} ${n(q[1])}`).join('')}L1440 160H0Z" fill="${C.night}"/>`;p.forEach((q,i)=>s+=Rk.dot(q[0],q[1],13,[C.gold,C.red,C.lemon,C.leaf][i%4]));s+=Rk.cord('M'+p.map(q=>`${n(q[0])} ${n(q[1]+30)}`).join('L'),6);return s;})();
const wheel=(()=>{let s=`<circle r="118" fill="#1b1a20"/><circle r="104" fill="#c9ced8"/><circle r="97" fill="${C.night}"/>`;for(let i=0;i<24;i++)s+=rot(`<path d="M0 0L6 -98" stroke="#eef1f5" stroke-width="2.6"/>`,i*15);for(let i=0;i<6;i++)s+=rot(at(Rk.petal(30,10,[C.red,C.gold][i%2],C.cream,C.deep),0,-52),i*60);return s+at(Rk.rosette(34,8,C.red,C.lemon,C.deep),0,0);})();
const axle=(()=>{let s='',x=0,i=0;const b=[C.red,C.cream,C.blue,C.cream,C.gold,C.cream,C.leaf,C.cream];while(x<1440){const w=i%2?14:66;s+=`<rect x="${x}" y="0" width="${w}" height="34" fill="${b[i%8]}"/>`;x+=w;i++;}return s;})();
const dip=(()=>at(rot(bakarkhani(120),16),250,170)+at(Rk.glass(),250,400,2.05)+at(rot(Rk.leaf(90,24),-62),104,574)+at(rot(Rk.leaf(90,24),62),396,574)+at(Rk.rose(46,{base:C.pink,tip:C.cream}),92,590)+at(Rk.rose(46,{base:C.pink,tip:C.cream}),408,590))();
const css=fs.readFileSync('page.css','utf8'); const b64=f=>fs.readFileSync('../../lib/fonts/'+f).toString('base64');
const fonts=`@font-face{font-family:RkAtma;src:url(data:font/ttf;base64,${b64('Atma-Bold.ttf')});font-display:swap}@font-face{font-family:RkAnek;src:url(data:font/ttf;base64,${b64('AnekBangla.ttf')});font-weight:100 800;font-stretch:75% 125%;font-display:swap}`;
const item=(id,art,o,name,bn,txt)=>`<li class="bread bread--${id}">${svg(300,300,at(med(138,art,o),150,150),'bread__art')}<div><h3>${name} <span lang="bn">${bn}</span></h3><p>${txt}</p></div></li>`;
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Bakarkhani, butter buns, toast biscuits and milk tea from a small bakery in Old Dhaka."><title>Tiya Bakery, Old Dhaka</title><style>${css}\n${fonts}</style></head><body>
${`<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Rk.defs}</svg>`}
<header class="tin"><div class="wrap tin__row"><a class="mark" href="#top">Tiya Bakery</a><nav aria-label="Page"><a href="#breads">Breads</a><a href="#dip">How to eat it</a><a href="#find">Find us</a></nav></div></header>
<main id="top"><section class="hero"><div class="plate">${svg(1640,500,hero,'plate__art','Two green parrots either side of a red heart that reads Tiya Bakery in Bengali')}</div>
<div class="hero__text"><h1>Bread worth stopping the rickshaw for</h1><p>Bakarkhani and milk tea, baked all day in Old Dhaka.</p><div class="acts"><a class="btn btn--main" href="#breads">See the breads</a><button class="btn" type="button" id="bell">Ring the bell</button></div></div></section>
<section class="hood" id="breads">${svg(1440,160,hood,'hood__edge','','preserveAspectRatio="none"')}<div class="wrap"><h2>Three breads and one glass of tea</h2><ul class="breads">
${item('big',bakarkhani(84),{rim:C.lemon,band:C.red,ground:C.teal},'Bakarkhani','বাকরখানি','Flat, crisp and layered, slapped on the wall of a clay oven. The one to order first.')}
${item('bun',at(bun(),0,2,.86),{band:C.pink,ground:C.blue},'Butter bun','মাখন বান','Split warm, buttered to the edge.')}
${item('toast',at(toast(),0,-2,.92),{rim:C.blush,band:C.teal,ground:C.plum},'Toast biscuit','টোস্ট বিস্কুট','Baked twice, so it survives the tea.')}
${item('tea',at(Rk.glass(),0,8,.8),{rim:C.lemon,band:C.blue,ground:C.red},'Milk tea','দুধ চা','Boiled with the milk in, never after.')}
</ul></div></section>
<section class="board" id="dip"><div class="wrap board__row"><div><h2>Dip it, count to three, eat it before it falls in</h2><p>Bakarkhani is dry on purpose. Tea is the other half of the recipe.</p></div>${svg(500,640,dip,'dip','A round bakarkhani dipped in a glass of milk tea')}</div></section>
<section class="find" id="find">${svg(1440,24,Rk.studs(12,1428,12,24,6),'studs','','preserveAspectRatio="xMidYMid slice"')}<div class="wrap find__row"><div class="pennant">${svg(120,120,at(Rk.lotus(52),60,84),'pennant__art')}<h2>Nazira Bazar, Old Dhaka</h2><p>Look for the green parrot over the door.</p></div><div class="pennant">${svg(120,120,at(Rk.rosette(52,9,C.gold,C.cream,C.red),60,60),'pennant__art')}<h2>Six in the morning until the last tray</h2><p>Fridays we start after lunch.</p></div></div>${svg(1440,24,Rk.studs(12,1428,12,24,6),'studs','','preserveAspectRatio="xMidYMid slice"')}</section></main>
<footer><div class="axle">${svg(1440,34,axle,'axle__bar','','preserveAspectRatio="none"')}${svg(240,240,`<g class="spin">${wheel}</g>`,'wheel wheel--l','','')}${svg(240,240,`<g class="spin">${wheel}</g>`,'wheel wheel--r','','')}</div><div class="wrap foot"><p>Drawn in code. The style belongs to the rickshaw painters of Bangladesh.</p><p>Tiya Bakery is a made-up shop for this sample.</p></div></footer>
<script>${fs.readFileSync('page.js','utf8')}</script></body></html>`;
fs.writeFileSync('bakery.html',html.replaceAll('viewBox="0 0 240 240"','viewBox="-120 -120 240 240"')); console.log((html.length/1e6).toFixed(2)+' MB');
