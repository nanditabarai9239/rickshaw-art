(()=>{const root=document.documentElement,calm=matchMedia('(prefers-reduced-motion:reduce)');
addEventListener('scroll',()=>{if(!calm.matches)root.style.setProperty('--turn',(scrollY*.35)+'deg')},{passive:true});
let ac;const bell=document.getElementById('bell'),hero=document.querySelector('.hero');
bell.addEventListener('click',()=>{ac=ac||new (window.AudioContext||webkitAudioContext)();const t=ac.currentTime+.02;[0,.16,.42,.58].forEach((d,i)=>[2140,3210,5320].forEach((f,k)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*(i%2?1.06:1);g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.12/(k+1),t+d+.004);g.gain.exponentialRampToValueAtTime(.0005,t+d+.7/(k+1));o.connect(g).connect(ac.destination);o.start(t+d);o.stop(t+d+.8)}));
hero.classList.remove('ring');void hero.offsetWidth;hero.classList.add('ring')});})();
