/* =====================================================================
   fx-extra.js
   1. Heroic exit scene  (inserted just before the footer)
   2. Floating back-to-top button
   3. Embers rising in the exit scene

   >>> EDIT THE TEXTS / IMAGE IN THE "CONFIG" BLOCK BELOW <<<
   ===================================================================== */
(function(){
  'use strict';

  /* ---------------- CONFIG: change me ---------------- */
  var CONFIG = {
    chapterJp   : '終章',                       // small Japanese word (final chapter)
    chapterText : 'Final chapter — the exit',

    // Big lines that appear one after another. Last one is drawn in black.
    lines: [
      'Built with curiosity.',
      'Shipped with discipline.',
      'Still just getting started.'
    ],

    name        : 'Darshil Sharma',
    role        : 'Full Stack Developer · Indore, India',
    toBeContinued: 'To be continued',          // typed out (keep it 15 characters)

    primaryButton: { text: 'Start a project →', href: '#contact' },
    topButtonText: '↑ Back to top',

    // Background picture (files art/cliff-800|1400|2200 .avif/.webp)
    art        : 'art/cliff',
    artPosition: '60% 60%'                      // move the person left/right/up/down
  };
  /* --------------------------------------------------- */

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root   = document.documentElement;

  /* ---------- go to top (works with the site's smooth scroll) ---------- */
  function goTop(btn){
    if(btn){
      btn.classList.add('is-launch');
      setTimeout(function(){ btn.classList.remove('is-launch'); }, 1000);
    }
    if(window.lenis && typeof window.lenis.scrollTo === 'function'){
      window.lenis.scrollTo(0, { duration: 2.4 });
    }else{
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  /* ---------- 1. heroic exit scene ---------- */
  function buildExit(){
    var footer = document.querySelector('footer.credits');
    if(!footer || document.querySelector('.fx-exit')) return null;

    var a = CONFIG.art;
    function srcset(ext){
      return a+'-800.'+ext+' 800w, '+a+'-1400.'+ext+' 1400w, '+a+'-2200.'+ext+' 2200w';
    }
    var lines = CONFIG.lines.map(function(t, i){
      return '<span class="fx-line" style="--i:'+i+'"><span>'+t+'</span></span>';
    }).join('');

    var sec = document.createElement('section');
    sec.className = 'fx-exit';
    sec.setAttribute('aria-label', 'Closing scene');
    sec.innerHTML =
      '<div class="fx-exit__sun" aria-hidden="true"></div>' +
      '<picture class="fx-exit__art" aria-hidden="true">' +
        '<source type="image/avif" srcset="'+srcset('avif')+'" sizes="100vw">' +
        '<source type="image/webp" srcset="'+srcset('webp')+'" sizes="100vw">' +
        '<img src="'+a+'-1400.webp" alt="" loading="lazy" decoding="async" style="object-position:'+CONFIG.artPosition+'">' +
      '</picture>' +
      '<canvas class="fx-exit__embers" aria-hidden="true"></canvas>' +
      '<div class="fx-exit__bar fx-exit__bar--top" aria-hidden="true"></div>' +
      '<div class="fx-exit__bar fx-exit__bar--bottom" aria-hidden="true"></div>' +
      '<div class="fx-exit__content">' +
        '<p class="fx-exit__label"><span class="jp" lang="ja">'+CONFIG.chapterJp+'</span>// '+CONFIG.chapterText+'</p>' +
        '<h2 class="fx-exit__lines">'+lines+'</h2>' +
        '<p class="fx-exit__name display" data-text="'+CONFIG.name+'">'+CONFIG.name+'</p>' +
        '<p class="fx-exit__role">'+CONFIG.role+'</p>' +
        '<p class="fx-exit__tbc"><span class="fx-exit__typed">'+CONFIG.toBeContinued+'</span><span class="fx-exit__cursor"></span></p>' +
        '<div class="fx-exit__cta">' +
          '<a class="fx-btn" href="'+CONFIG.primaryButton.href+'">'+CONFIG.primaryButton.text+'</a>' +
          '<button type="button" class="fx-btn fx-btn--ghost fx-btn--top" data-fx-top>'+CONFIG.topButtonText+'</button>' +
        '</div>' +
      '</div>';

    footer.parentNode.insertBefore(sec, footer);

    sec.querySelector('[data-fx-top]').addEventListener('click', function(){ goTop(null); });

    /* replay every time the scene enters the screen */
    if('IntersectionObserver' in window && !reduce){
      new IntersectionObserver(function(entries){
        entries.forEach(function(e){
          if(e.isIntersecting && e.intersectionRatio > .25) sec.classList.add('is-live');
          else if(!e.isIntersecting) sec.classList.remove('is-live');
        });
      }, { threshold:[0, .25] }).observe(sec);
    }else{
      sec.classList.add('is-live');
    }
    embers(sec);
    return sec;
  }

  /* ---------- 3. embers inside the exit scene ---------- */
  function embers(sec){
    var cv = sec.querySelector('.fx-exit__embers'), ctx = cv.getContext('2d');
    var W = 0, H = 0, P = [], vis = false, t0 = performance.now();
    var colors = ['#ffe29a', '#ffb03a', '#fff3d0', '#ff6a4a'];

    function size(){
      var dpr = 1;
      W = sec.clientWidth; H = sec.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function spawn(p, init){
      p.x = Math.random() * W;
      p.y = init ? Math.random() * H : H * (.85 + Math.random() * .2);
      p.r = 1 + Math.random() * 2.8;
      p.vy = -(.4 + Math.random() * 1.1);
      p.vx = (Math.random() - .3) * .8;
      p.ph = Math.random() * 6.283;
      p.c  = colors[(Math.random() * colors.length) | 0];
      p.life = init ? Math.random() * 300 : 0;
      p.max = 300 + Math.random() * 400;
      return p;
    }
    size();
    var N = W < 700 ? 20 : 45;
    for(var i = 0; i < N; i++) P.push(spawn({}, true));
    addEventListener('resize', size);

    function frame(now){
      if(!vis) return;
      requestAnimationFrame(frame);
      if(reduce || root.getAttribute('data-motion') === 'off'){ ctx.clearRect(0,0,W,H); return; }
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      for(var i = 0; i < P.length; i++){
        var p = P[i]; p.life++;
        p.x += p.vx + Math.sin(t * 1.3 + p.ph) * .45;
        p.y += p.vy;
        var k = p.life / p.max;
        if(k >= 1 || p.y < -20){ spawn(p, false); continue; }
        var a = k < .1 ? k / .1 : k > .7 ? (1 - k) / .3 : 1;
        ctx.globalAlpha = a * (.6 + .4 * Math.sin(t * 8 + p.ph));
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(en){
        vis = en[0].isIntersecting;
        if(vis) requestAnimationFrame(frame);
      }).observe(sec);
    }
  }

  /* ---------- 2. floating back-to-top button ---------- */
  function buildTopButton(exitSection){
    if(document.querySelector('.fx-top')) return;
    var R = 21, C = 2 * Math.PI * R;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'fx-top'; b.setAttribute('aria-label', 'Back to top');
    b.innerHTML =
      '<svg viewBox="0 0 48 48" aria-hidden="true">' +
        '<circle class="fx-top__track" cx="24" cy="24" r="'+R+'"/>' +
        '<circle class="fx-top__ring"  cx="24" cy="24" r="'+R+'" stroke-dasharray="'+C+'" stroke-dashoffset="'+C+'"/>' +
      '</svg><span class="fx-top__arrow" aria-hidden="true">↑</span>';
    document.body.appendChild(b);
    var ring = b.querySelector('.fx-top__ring');
    b.addEventListener('click', function(){ goTop(b); });

    var tick = false, exitVisible = false;
    function update(){
      tick = false;
      var max = root.scrollHeight - innerHeight;
      var p = max > 0 ? Math.min(1, scrollY / max) : 0;
      ring.style.strokeDashoffset = C * (1 - p);
      b.classList.toggle('is-show', scrollY > 700);
      b.classList.toggle('is-hidden', exitVisible);   // big button is already on screen
    }
    addEventListener('scroll', function(){ if(!tick){ tick = true; requestAnimationFrame(update); } }, { passive:true });
    addEventListener('resize', update);
    if(exitSection && 'IntersectionObserver' in window){
      new IntersectionObserver(function(en){ exitVisible = en[0].intersectionRatio > .3; update(); },
        { threshold:[0, .3] }).observe(exitSection);
    }
    update();
  }

  function start(){
    var sec = buildExit();
    buildTopButton(sec);
  }
  /* wait until the framework has finished hydrating */
  function go(){ setTimeout(start, 1300); }
  if(document.readyState === 'complete') go(); else addEventListener('load', go);
})();
