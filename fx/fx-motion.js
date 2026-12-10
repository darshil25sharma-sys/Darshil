/* =====================================================================
   fx-motion.js
   1. SMOOTH SCROLL   (wheel / keys / anchor links / window.lenis.scrollTo)
   2. ANIMATION ON EVERY ELEMENT as it scrolls into view
        headings -> word by word      paragraphs, labels, buttons -> rise
        pictures -> wiped open        project cards -> tilt + rise
        photos -> dealt like polaroids
   3. SCROLL EFFECTS  parallax, picture zoom, sliding big text, ink-fill text
   4. MOUSE EFFECTS   magnetic buttons, 3D tilt on cards

   The original site has its own animation engine, but in your copy it
   never starts (so cards appeared only after 7 seconds and nothing was
   smooth). This file replaces it. If the original engine ever works,
   this file switches itself off.

   Load it at the END of <body>:   <script src="fx/fx-motion.js" defer></script>
   ===================================================================== */
(function(){
  'use strict';

  /* ---------------- SETTINGS: change me ---------------- */
  var SETTINGS = {
    smoothScroll : true,
    smoothness   : 0.085,     // 0.05 = very floaty ... 0.2 = tight
    wheelSpeed   : 1,         // 1 = normal, 1.5 = faster
    stagger      : 0.085,     // seconds between neighbours that appear together
    maxStagger   : 0.6       // never wait longer than this
  };
  /* ------------------------------------------------------- */

  var root   = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce || root.getAttribute('data-motion') === 'off') return;

  var IO = 'IntersectionObserver' in window;
  var touch = matchMedia('(hover: none), (pointer: coarse)').matches;


  /* =================================================================
     1. SMOOTH SCROLL
     ================================================================= */
  function smoothScroll(){
    if(!SETTINGS.smoothScroll || touch || window.lenis) return;
    root.classList.add('fx-smooth');

    var current = scrollY, target = scrollY, running = false, tween = null, own = false;
    function max(){ return Math.max(0, root.scrollHeight - innerHeight); }
    function clamp(v){ return Math.min(max(), Math.max(0, v)); }

    function frame(now){
      if(tween){                                                  // timed scroll (back-to-top, links)
        var k = Math.min(1, (now - tween.t0) / tween.ms);
        var e = k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3) / 2;   // ease in-out cubic
        current = tween.from + (tween.to - tween.from) * e;
        if(k >= 1){ tween = null; target = current; }
      }else{                                                      // wheel scroll (glide)
        var d = target - current;
        if(Math.abs(d) < .4){ current = target; running = false; }
        else current += d * SETTINGS.smoothness * 1.6;
      }
      own = true; scrollTo(0, current); own = false;
      if(running || tween) requestAnimationFrame(frame);
      else running = false;
    }
    function start(){ if(!running){ running = true; requestAnimationFrame(frame); } }

    /* inside a scrollable box (textarea, code box ...) let the browser do it */
    function insideScroller(el){
      while(el && el !== document.body && el !== root){
        var cs = getComputedStyle(el);
        if(/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2) return true;
        el = el.parentElement;
      }
      return false;
    }

    addEventListener('wheel', function(e){
      if(e.ctrlKey || root.classList.contains('fx-intro')) return;       // pinch-zoom / intro running
      if(insideScroller(e.target)) return;
      e.preventDefault();
      var dy = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
      tween = null;
      target = clamp(target + dy * SETTINGS.wheelSpeed);
      start();
    }, { passive:false });

    /* keyboard */
    addEventListener('keydown', function(e){
      var a = document.activeElement, tag = a && a.tagName;
      if(/INPUT|TEXTAREA|SELECT|BUTTON/.test(tag) || (a && a.isContentEditable) || e.ctrlKey || e.metaKey || e.altKey) return;
      var dy = 0;
      if(e.key === 'ArrowDown') dy = 90; else if(e.key === 'ArrowUp') dy = -90;
      else if(e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) dy = innerHeight * .88;
      else if(e.key === 'PageUp'   || (e.key === ' ' &&  e.shiftKey)) dy = -innerHeight * .88;
      else if(e.key === 'Home'){ api.scrollTo(0); e.preventDefault(); return; }
      else if(e.key === 'End'){ api.scrollTo(max()); e.preventDefault(); return; }
      else return;
      e.preventDefault(); tween = null; target = clamp(target + dy); start();
    });

    /* user dragged the scrollbar / something else moved the page: stay in sync */
    addEventListener('scroll', function(){
      if(own) return;
      if(!running && !tween){ current = target = scrollY; }
    }, { passive:true });
    addEventListener('resize', function(){ target = clamp(target); });

    /* in-page links  (#work, index.html#contact ...) */
    document.addEventListener('click', function(e){
      var a = e.target.closest && e.target.closest('a[href*="#"]');
      if(!a || e.defaultPrevented || e.button) return;
      var u; try{ u = new URL(a.href, location.href); }catch(x){ return; }
      if(u.pathname.replace(/index\.html$/, '') !== location.pathname.replace(/index\.html$/, '') || !u.hash) return;
      var el = document.getElementById(decodeURIComponent(u.hash.slice(1)));
      if(!el) return;
      e.preventDefault();
      api.scrollTo(el.getBoundingClientRect().top + scrollY);
      try{ history.pushState(null, '', u.hash); }catch(x){}
    });

    /* other code (the back-to-top button in fx-extra.js) uses this */
    var api = window.lenis = {
      scrollTo: function(y, opts){
        if(typeof y !== 'number'){ y = y && y.getBoundingClientRect ? y.getBoundingClientRect().top + scrollY : 0; }
        var ms = ((opts && opts.duration) || 1.4) * 1000;
        tween = { from: current, to: clamp(y), t0: performance.now(), ms: ms };
        running = true; requestAnimationFrame(frame);
      }
    };
  }


  /* =================================================================
     2. ANIMATION ON EVERY ELEMENT
     ================================================================= */
  /* What gets animated, and how. First match wins.
     [ CSS selector , effect ]   effects: rise | words | wipe | card | deal | swing | fade | zoom | left | right   */
  var RULES = [
    ['.chead__ghost',                      'zoom'],
    ['h1:not(.hero__name), h2, h3, h4',    'words'],
    ['.panel',                             'card'],
    ['.snap',                              'deal'],
    ['picture.art:not(.statement__art)',  'wipe'],
    ['.ticket',                            'swing'],
    ['.row, .xrow, dl > div',              'left'],
    ['p, li, figcaption, dt, dd, label, .label, .tag, .btn, .textlink, .stat, .chip, blockquote, form, input, textarea, button', 'rise']
  ];
  /* never touch these (they have their own animation or must stay still) */
  var SKIP = '.hero, .topbar, .rail, .tapes, .loader, .grain, .fx-exit, .fx-top, .fx-progress, .statement__text, .volume, .credits__kan, .sr-only, script, style, [hidden], .tape, .tape__track';

  function matches(el, sel){ return el.matches ? el.matches(sel) : false; }

  function splitWords(el){
    var i = 0;
    (function walk(node){
      [].slice.call(node.childNodes).forEach(function(n){
        if(n.nodeType === 3){
          if(!n.nodeValue.trim()) return;
          var frag = document.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach(function(p){
            if(!p) return;
            if(/^\s+$/.test(p)){ frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement('span'); w.className = 'fx-w';
            var s = document.createElement('span'); s.className = 'fx-wi'; s.style.setProperty('--i', i++);
            s.textContent = p; w.appendChild(s); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        }else if(n.nodeType === 1 && !/^(BR|SVG|IMG|CANVAS)$/i.test(n.tagName) && !n.classList.contains('sr-only')){
          walk(n);
        }
      });
    })(el);
  }

  function collect(scope){
    var all = [].slice.call(scope.querySelectorAll('*'));
    var found = [];
    all.forEach(function(el){
      if(el.closest(SKIP)) return;
      for(var i = 0; i < RULES.length; i++){
        if(matches(el, RULES[i][0])){ found.push({ el: el, fx: RULES[i][1] }); return; }
      }
    });
    /* an element inside another animated element is not animated again */
    var set = new Set(found.map(function(f){ return f.el; }));
    return found.filter(function(f){
      for(var p = f.el.parentElement; p; p = p.parentElement){ if(set.has(p)) return false; }
      return true;
    });
  }

  function arm(item){
    var el = item.el, fx = item.fx;
    if(el.hasAttribute('data-parallax') && (fx === 'rise' || fx === 'left' || fx === 'right' || fx === 'zoom')) fx = 'fade';
    if(fx === 'card'){                                   // the project title also slides in word by word
      var t = el.querySelector('.pcard__title');
      if(t && !t.querySelector('.fx-w')) splitWords(t);
    }
    if(fx === 'words'){ splitWords(el); el.classList.add('fx-words-pre'); }
    else el.classList.add('fx-pre', 'fx-e-' + fx);
    item.kind = fx;
  }

  function reveal(list){
    /* things that appear together get a small stagger, in screen order */
    list.sort(function(a, b){
      var ra = a.el.getBoundingClientRect(), rb = b.el.getBoundingClientRect();
      return (ra.top - rb.top) || (ra.left - rb.left);
    });
    list.forEach(function(item, n){
      var d = Math.min(SETTINGS.maxStagger, n * SETTINGS.stagger);
      item.el.style.setProperty('--fx-d', d + 's');
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ item.el.classList.add('fx-in'); }); });
      /* clean up afterwards so hover styles / the site's own transitions come back */
      setTimeout(function(){
        item.el.classList.remove('fx-pre', 'fx-in', 'fx-words-pre', 'fx-e-' + item.kind);
        item.el.style.removeProperty('--fx-d');
      }, (d + (item.kind === 'card' ? 3.9 : item.kind === 'swing' ? 3.3 : 2.4)) * 1000);
    });
  }

  function reveals(){
    var items = collect(document.querySelector('main') || document.body);
    items.forEach(arm);
    if(!IO){ reveal(items); return; }
    var map = new Map(items.map(function(it){ return [it.el, it]; }));
    /* pictures are clipped to a sliver while waiting, so they need their own observer (threshold 0) */
    var ioWipe = new IntersectionObserver(function(entries){
      var batch = [];
      entries.forEach(function(e){
        if(!e.isIntersecting) return;
        var it = map.get(e.target); if(!it) return;
        ioWipe.unobserve(e.target); batch.push(it);
      });
      if(batch.length) reveal(batch);
    }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
    var io = new IntersectionObserver(function(entries){
      var batch = [];
      entries.forEach(function(e){
        if(!e.isIntersecting) return;
        var it = map.get(e.target); if(!it) return;
        io.unobserve(e.target); batch.push(it);
      });
      if(batch.length) reveal(batch);
    }, { threshold: .08, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function(it){ (it.kind === 'wipe' ? ioWipe : io).observe(it.el); });
    /* failsafe: nothing may stay hidden */
    setTimeout(function(){
      items.forEach(function(it){
        if(it.el.classList.contains('fx-pre') || it.el.classList.contains('fx-words-pre')){
          var r = it.el.getBoundingClientRect();
          if(r.top < innerHeight * 1.2 && !it.el.classList.contains('fx-in')){ io.unobserve(it.el); ioWipe.unobserve(it.el); reveal([it]); }
        }
      });
    }, 4500);
  }

  /* ----- first screen (the hero): enters after the intro ----- */
  function hero(){
    var h = document.querySelector('section.hero');
    if(!h) return;
    var plan = [
      ['[data-intro="fade"].hero__top',        'rise', .00],
      ['.hero__slash [data-intro="slash"]',    'grow', .15],
      ['.hero__line',                          'rise', .20],
      ['.hero__lede',                          'rise', .70],
      ['.hero__cta',                           'rise', .85],
      ['.hero__meta',                          'rise', 1.0]
    ];
    var armed = [];
    plan.forEach(function(p){
      [].forEach.call(h.querySelectorAll(p[0]), function(el, i){
        el.classList.add('fx-pre', 'fx-e-' + p[1]);
        if(p[1] === 'rise' && el.classList.contains('hero__line')) el.style.setProperty('--fx-dist', '90px');
        armed.push({ el: el, fx: p[1], d: p[2] + i * .12 });
      });
    });
    function go(){
      armed.forEach(function(it){
        it.el.style.setProperty('--fx-d', it.d + 's');
        requestAnimationFrame(function(){ requestAnimationFrame(function(){ it.el.classList.add('fx-in'); }); });
        setTimeout(function(){
          it.el.classList.remove('fx-pre', 'fx-in', 'fx-e-' + it.fx);
          it.el.style.removeProperty('--fx-d'); it.el.style.removeProperty('--fx-dist');
        }, (it.d + 2.6) * 1000);
      });
    }
    if(root.classList.contains('fx-intro')) addEventListener('fx:intro-release', go, { once:true });
    else setTimeout(go, 150);
    setTimeout(go, 14000);                                   // safety (go() twice is harmless)
  }


  /* =================================================================
     3. SCROLL EFFECTS  (parallax, zoom, sliding text, ink-fill text)
     ================================================================= */
  function scrollEffects(){
    var main = document.querySelector('main') || document.body;
    var par  = [].slice.call(main.querySelectorAll('[data-parallax]'));
    var zoom = [].slice.call(main.querySelectorAll('[data-zoom]'));
    var slide = [].slice.call(main.querySelectorAll('[data-scrub-x]'));
    var ink  = [].slice.call(main.querySelectorAll('[data-inkfill]'));
    ink.forEach(function(e){ e.classList.add('is-fill'); });

    function prog(el, from, to){            /* 0 -> 1 while the element's top moves from "from" to "to" (fractions of screen height) */
      var r = el.getBoundingClientRect(), vh = innerHeight;
      var a = vh * from, b = vh * to;
      return Math.min(1, Math.max(0, (a - r.top) / (a - b)));
    }
    function visible(el){ var r = el.getBoundingClientRect(); return r.bottom > -200 && r.top < innerHeight + 200; }

    function update(){
      par.forEach(function(el){
        var host = el.parentElement || el;
        if(!visible(host)) return;
        var r = host.getBoundingClientRect();
        var p = ((r.top + r.height / 2) - innerHeight / 2) / (innerHeight / 2 + r.height / 2);   // -1 .. 1
        var amount = parseFloat(el.getAttribute('data-parallax')) || 0;
        el.style.translate = '0 ' + (p * amount).toFixed(2) + '%';
      });
      zoom.forEach(function(el){
        var img = el.querySelector('img') || el;
        if(!visible(el)) return;
        var z = parseFloat(el.getAttribute('data-zoom')) || 1.1;
        var p = prog(el, 1, .1);
        img.style.scale = (1 + (z - 1) * (1 - p)).toFixed(4);     // starts zoomed in, settles to 1 as you scroll
      });
      slide.forEach(function(el){
        var host = el.parentElement || el;
        if(!visible(host)) return;
        var amount = parseFloat(el.getAttribute('data-scrub-x')) || 0;
        el.style.translate = (amount * prog(host, 1, -.2)).toFixed(2) + '% 0';
      });
      ink.forEach(function(el){
        if(!visible(el)) return;
        var spans = [].slice.call(el.children).filter(function(c){ return c.tagName === 'SPAN'; });
        var p = prog(el, .92, .35);
        spans.forEach(function(s, i){
          var local = Math.min(1, Math.max(0, p * spans.length - i));
          s.style.setProperty('--f', local.toFixed(3));
        });
      });
    }
    var tick = false;
    addEventListener('scroll', function(){ if(!tick){ tick = true; requestAnimationFrame(function(){ tick = false; update(); }); } }, { passive:true });
    addEventListener('resize', update);
    update();
  }


  /* =================================================================
     4. MOUSE EFFECTS
     ================================================================= */
  function mouseEffects(){
    if(touch) return;
    /* magnetic buttons */
    [].forEach.call(document.querySelectorAll('[data-magnetic]'), function(el){
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        el.style.transition = 'translate .12s linear';
        el.style.translate = (dx * .22).toFixed(1) + 'px ' + (dy * .3).toFixed(1) + 'px';
      });
      el.addEventListener('pointerleave', function(){
        el.style.transition = 'translate .5s cubic-bezier(.16,1,.3,1)'; el.style.translate = '0 0';
      });
    });
    /* light that follows the mouse over project cards */
    [].forEach.call(document.querySelectorAll('.pcard'), function(el){
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    /* 3D tilt on cards */
    [].forEach.call(document.querySelectorAll('[data-tilt]'), function(el){
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transition = 'transform .12s linear';
        el.style.transform = 'perspective(1000px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg) translateZ(0)';
      });
      el.addEventListener('pointerleave', function(){
        el.style.transition = 'transform .7s cubic-bezier(.16,1,.3,1)'; el.style.transform = '';
      });
    });
  }



  /* =================================================================
     5. ENDLESS TEXT BAND  ("Full stack ✦ No fluff ✦ Real ship ✦ ...")
        The words are repeated and glide left forever. The end joins the
        start, so there is never an empty gap. Scrolling speeds it up
        (scroll down = faster, scroll up = it reverses).
     ================================================================= */
  function loopBand(){
    var p = document.querySelector('.statement__text');
    if(!p || p.getAttribute('data-fx-loop')) return;
    p.setAttribute('data-fx-loop', '1');
    p.removeAttribute('data-scrub-x');                 // the old scroll-slide is replaced by this loop
    p.removeAttribute('data-inkfill');
    p.classList.add('is-fill');
    var BAND = { pxPerSecond: 70, scrollBoost: 0.9 };  // <- speed settings

    var first = [].slice.call(p.children);
    var sep = document.createElement('i'); sep.textContent = '\u2726'; p.appendChild(sep);   // star between the end and the start
    var one = first.concat([sep]);
    /* words that were outlines stay outlines, the others are solid */
    first.forEach(function(s){ if(s.tagName === 'SPAN') s.style.setProperty('--f', s.classList.contains('outline-text') ? 0 : 1); });

    /* length of one full set (to the pixel) */
    var gap = parseFloat(getComputedStyle(p).columnGap) || 0;
    var W = one.reduce(function(sum, n){ return sum + n.getBoundingClientRect().width + gap; }, 0);
    var copies = Math.ceil((innerWidth * 1.2) / W) + 1;
    for(var c = 0; c < copies; c++){
      one.forEach(function(n){
        var k = n.cloneNode(true);
        if(k.tagName === 'SPAN') k.style.setProperty('--f', n.style.getPropertyValue('--f'));
        p.appendChild(k);
      });
    }
    p.style.willChange = 'translate';

    var x = 0, last = performance.now(), lastY = scrollY, vis = true;
    if(IO) new IntersectionObserver(function(en){ vis = en[0].isIntersecting; if(vis){ last = performance.now(); requestAnimationFrame(tick); } }, { rootMargin: '200px' }).observe(p.parentElement || p);
    function tick(now){
      if(!vis) return;
      requestAnimationFrame(tick);
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      var dy = scrollY - lastY; lastY = scrollY;
      x += BAND.pxPerSecond * dt + dy * BAND.scrollBoost;
      x = ((x % W) + W) % W;                              // wrap = seamless loop
      p.style.translate = (-x).toFixed(2) + 'px 0';
    }
    requestAnimationFrame(tick);
  }


  /* =================================================================
     6. 3D BOOK  (the "Vol. 01" book in the footer)
        - drag it with the mouse / finger to spin it
        - it keeps turning slowly by itself
        - scrolling the page turns it too
        - it leans towards the mouse when you hover
     ================================================================= */
  function book(){
    var vol = document.querySelector('.volume');
    var b = vol && vol.querySelector('.volume__book');
    if(!b || vol.getAttribute('data-fx-book')) return;
    vol.setAttribute('data-fx-book', '1');
    vol.style.pointerEvents = 'auto'; vol.style.cursor = 'grab'; vol.style.touchAction = 'pan-y';
    vol.setAttribute('title', 'Drag to spin');
    var BOOK = { idleSpin: 14, scrollSpin: 0.32, leanX: 14, leanY: 22 };   // <- settings

    var ry = 30, rx = 9, vel = 0, drag = false, px = 0, py = 0, lx = 0, ly = 0, hx = 0, hy = 0, hover = false;
    var lastScroll = scrollY, last = performance.now(), vis = false;

    vol.addEventListener('pointerdown', function(e){ drag = true; px = e.clientX; py = e.clientY; vel = 0; vol.setPointerCapture(e.pointerId); vol.style.cursor = 'grabbing'; });
    vol.addEventListener('pointermove', function(e){
      var r = vol.getBoundingClientRect();
      hx = (e.clientX - (r.left + r.width / 2)) / r.width;  hy = (e.clientY - (r.top + r.height / 2)) / r.height; hover = true;
      if(!drag) return;
      var dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
      ry += dx * .6; rx = Math.max(-40, Math.min(45, rx - dy * .35)); vel = dx * .6;
    });
    function up(){ drag = false; vol.style.cursor = 'grab'; }
    vol.addEventListener('pointerup', up); vol.addEventListener('pointercancel', up);
    vol.addEventListener('pointerleave', function(){ hover = false; hx = hy = 0; });

    if(IO) new IntersectionObserver(function(en){ vis = en[0].isIntersecting; if(vis){ last = performance.now(); lastScroll = scrollY; requestAnimationFrame(frame); } }, { rootMargin: '150px' }).observe(vol);
    function frame(now){
      if(!vis) return;
      requestAnimationFrame(frame);
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      var ds = scrollY - lastScroll; lastScroll = scrollY;
      if(!drag){
        vel *= .94;                                              // inertia after letting go
        ry += vel + BOOK.idleSpin * dt + ds * BOOK.scrollSpin;   // idle spin + scroll spin
        rx += (9 - rx) * .04;                                    // lean back to the resting angle
      }
      var tx = rx + (hover && !drag ? -hy * BOOK.leanX : 0);
      var ty = ry + (hover && !drag ?  hx * BOOK.leanY : 0);
      b.style.transform = 'rotateX(' + tx.toFixed(2) + 'deg) rotateY(' + ty.toFixed(2) + 'deg)';
    }
    requestAnimationFrame(frame);
  }



  /* =================================================================
     EYES - the eyelids are tied to your scroll.
     Scroll down  -> the eyes open.   Scroll up -> they close again.
     (the lids themselves are created by fx.js; this only moves them)
     ================================================================= */
  function eyeScrub(){
    var box = null, ticking = false, cur = -1;
    function find(){ box = document.querySelector('.statement__cut'); return box && box.querySelector('.fx-lid'); }
    function ease(t){ return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2; }
    function update(){
      ticking = false;
      var r = box.getBoundingClientRect(), vh = innerHeight;
      if(r.bottom < -50 || r.top > vh + 50) return;
      var from = vh - r.height * .6, to = vh * .04;                // closed while it slides in, fully open when its top nears the screen top (bigger gap = slower opening)
      var t = Math.max(0, Math.min(1, (from - r.top) / Math.max(1, from - to)));
      var o = ease(t);
      o = Math.max(0, o - Math.sin(Math.min(1, t * 1.4) * Math.PI * 3) * .06 * (1 - t)); // tiny flutter, like a real eye
      if(Math.abs(o - cur) < .002) return; cur = o;
      box.style.setProperty('--lid', o.toFixed(4));
      box.style.setProperty('--flash', (Math.max(0, 1 - Math.abs(t - .55) * 5) * .5).toFixed(3));
    }
    function onScroll(){ if(!ticking){ ticking = true; requestAnimationFrame(update); } }
    var tries = 0;
    (function wait(){
      if(find()){
        box.classList.add('fx-eye-scrub');
        addEventListener('scroll', onScroll, { passive:true }); addEventListener('resize', onScroll);
        update();
      }else if(tries++ < 40) setTimeout(wait, 250);
    })();
  }


  /* =================================================================
     CURSOR - the red follower circle.
     Hover a project card -> it grows into a red "OPEN" circle.
     Hover any link/button -> it becomes a ring.
     (the label text comes from  data-cursor="Open"  in the HTML)
     ================================================================= */
  function cursor(){
    var el = document.querySelector('.cursor'); if(!el) return;
    if(!matchMedia('(hover:hover) and (pointer:fine)').matches) return;     // phones: no cursor
    var label = el.querySelector('.cursor__label');
    var x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, running = false;
    function loop(){
      cx += (x - cx) * .5; cy += (y - cy) * .5;
      el.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      if(Math.abs(x - cx) > .1 || Math.abs(y - cy) > .1) requestAnimationFrame(loop); else running = false;
    }
    addEventListener('pointermove', function(e){
      x = e.clientX; y = e.clientY; el.classList.add('is-on');
      if(!running){ running = true; requestAnimationFrame(loop); }
    }, { passive:true });
    document.addEventListener('pointerover', function(e){
      var t = e.target.closest ? e.target : e.target.parentElement; if(!t) return;
      var c = t.closest('[data-cursor]');
      if(c){ label.textContent = c.getAttribute('data-cursor'); el.classList.add('is-label'); el.classList.remove('is-link'); return; }
      el.classList.remove('is-label');
      el.classList.toggle('is-link', !!t.closest('a,button,[role=button],input,textarea,summary'));
    });
    document.documentElement.addEventListener('pointerleave', function(){ el.classList.remove('is-on'); });
  }

  /* if the big heading font did not load (opened without a server), use smaller headings so nothing overlaps */
  function fontGuard(){
    if(!document.fonts || !document.fonts.ready) return;
    document.fonts.ready.then(function(){
      try{ if(!document.fonts.check('1em Anton')) document.documentElement.classList.add('fx-no-display-font'); }catch(e){}
    });
  }


  /* =================================================================
     MOUSE TRAIL - one smooth INK BRUSH stroke that follows the pointer.
     It is thick at the pointer, thins to a sharp point, and shrinks away when you stop.
     Black ink on light parts of the page, cream ink on dark parts.
     TRAIL = { life: how long the tail lasts (ms), width: thickness at the pointer (px),
               follow: 0.1 (lazy, silky) ... 0.6 (tight), drops: 0-1 ink droplets when moving fast }
     ================================================================= */
  var TRAIL = { life: 300, width: 9, follow: .65, drops: .7 };   // drops = ink dots left behind (they fade after ~2 s)
  function trail(){
    if(!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    if(matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var cv = document.createElement('canvas'); cv.className = 'fx-trail'; cv.setAttribute('aria-hidden','true');
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'), W = 0, H = 0, running = false, active = false;
    var tx = 0, ty = 0, hx = 0, hy = 0, pts = [], drops = [], ink = '#0f0f0f', lastCheck = 0;
    function size(){ W = cv.width = innerWidth; H = cv.height = innerHeight; }
    size(); addEventListener('resize', size);

    /* dark or light under the pointer?  (checked ~8 times a second, not every frame) */
    function lum(c){ var m = c.match(/[\d.]+/g); if(!m) return null; if(m.length > 3 && +m[3] === 0) return null; return (.2126*m[0] + .7152*m[1] + .0722*m[2]) / 255; }
    function pickInk(x, y){
      var el = document.elementFromPoint(x, y), L = null;
      while(el && el !== document.documentElement){
        if(el.matches && el.matches('.on-ink,.contact,.fx-exit,[class*="--ink"]')){ L = 0; break; }
        L = lum(getComputedStyle(el).backgroundColor); if(L !== null) break; el = el.parentElement;
      }
      ink = (L !== null && L < .45) ? '#ece7dc' : '#0f0f0f';
    }

    addEventListener('pointermove', function(e){
      tx = e.clientX; ty = e.clientY;
      if(!active){ active = true; hx = tx; hy = ty; }
      var now = performance.now();
      if(now - lastCheck > 120){ lastCheck = now; pickInk(tx, ty); }
      if(!running){ running = true; requestAnimationFrame(frame); }
    }, { passive:true });
    document.documentElement.addEventListener('pointerleave', function(){ active = false; });

    function frame(now){
      var dx = tx - hx, dy = ty - hy;
      hx += dx * TRAIL.follow; hy += dy * TRAIL.follow;                 // the brush tip eases toward the pointer
      var sp = Math.sqrt(dx*dx + dy*dy) * TRAIL.follow;                 // pixels moved this frame
      if(active && sp > .25){
        pts.push({ x:hx, y:hy, t:now, f:Math.min(1, .4 + sp / 14) });   // faster stroke = fatter ink
        if(sp > 2.5 && Math.random() < TRAIL.drops * .5) drops.push({ x:hx + (Math.random()-.5)*16, y:hy + (Math.random()-.5)*16, vx:(Math.random()-.5)*.5, vy:(Math.random()-.5)*.5, t:now, r:1.2 + Math.random()*3.8, life:1500 + Math.random()*1000 });
      }
      while(pts.length && now - pts[0].t > TRAIL.life) pts.shift();
      drops = drops.filter(function(d){ return now - d.t < d.life; });
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = ink;

      var n = pts.length;
      if(n > 2){
        var L = [], R = [];
        for(var i = 0; i < n; i++){
          var p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
          var nx = -(b.y - a.y), ny = (b.x - a.x), len = Math.sqrt(nx*nx + ny*ny) || 1; nx /= len; ny /= len;
          var k = 1 - (now - p.t) / TRAIL.life;                              // 1 fresh ... 0 gone
          var w = TRAIL.width * p.f * Math.pow(Math.max(k, 0), 1.35) * .5;   // half-width: sharp tail, round head
          L.push({ x:p.x + nx*w, y:p.y + ny*w }); R.push({ x:p.x - nx*w, y:p.y - ny*w });
        }
        ctx.beginPath(); ctx.moveTo(L[0].x, L[0].y);
        for(var j = 1; j < n - 1; j++) ctx.quadraticCurveTo(L[j].x, L[j].y, (L[j].x + L[j+1].x) / 2, (L[j].y + L[j+1].y) / 2);
        ctx.lineTo(L[n-1].x, L[n-1].y);
        var hd = pts[n - 1], hw = Math.max(.1, Math.hypot(L[n-1].x - R[n-1].x, L[n-1].y - R[n-1].y) / 2);
        ctx.arc(hd.x, hd.y, hw, Math.atan2(L[n-1].y - hd.y, L[n-1].x - hd.x), Math.atan2(R[n-1].y - hd.y, R[n-1].x - hd.x), false);
        for(var m = n - 2; m > 0; m--) ctx.quadraticCurveTo(R[m].x, R[m].y, (R[m].x + R[m-1].x) / 2, (R[m].y + R[m-1].y) / 2);
        ctx.lineTo(R[0].x, R[0].y); ctx.closePath(); ctx.fill();
      }
      for(var q = 0; q < drops.length; q++){                                 // little ink flicks
        var d = drops[q], kk = 1 - (now - d.t) / d.life; d.x += d.vx; d.y += d.vy; d.vx *= .96; d.vy *= .96;
        ctx.globalAlpha = Math.max(0, kk); ctx.beginPath(); ctx.arc(d.x, d.y, d.r * kk + .3, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if(pts.length || drops.length || (active && (Math.abs(tx - hx) > .3 || Math.abs(ty - hy) > .3))) requestAnimationFrame(frame); else running = false;
    }
  }


  /* =================================================================
     HERO ALIVE  (1) the boy's coat + scarf flow in the wind   (2) grey cloud streaks drift right -> left
                 (3) the two tapes slam in, cross more as you scroll, and speed up when you scroll fast
                 (4) the page slides OVER the hero (hero moves slower than the page)
     ================================================================= */
  var WIND = { coat: .016, scarf: .012, speed: 1 };
  /* the boy himself: sway = how far he leans side to side | breathe = chest rising | hair = hair ripple
     (bigger number = more movement)  | lift = extra px the picture sits above the black tapes so the rails + city stay visible */
  var PERSON = { sway: .010, breathe: .005, hair: .0016, hips: .80, left: .46, lift: 30 };      // coat/scarf = how far the cloth moves (fraction of picture) | speed = wave speed

  function living(){
    var box = document.querySelector('section.hero .living'); if(!box) return;
    var img = box.querySelector('.living__img'), cv = box.querySelector('.living__canvas');
    if(!img || !cv || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var ctx = cv.getContext('2d'); if(!ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5), W = 0, H = 0, S = 1, ox = 0, oy = 0, iw = 0, ih = 0;
    var seen = true, running = false, ready = false, src = img, lift = 0;

    function layout(){
      W = Math.round(box.offsetWidth * dpr); H = Math.round(box.offsetHeight * dpr);
      iw = img.naturalWidth; ih = img.naturalHeight;
      if(!W || !H || !iw) return false;
      cv.width = W; cv.height = H;
      S = Math.max(W / iw, H / ih);                       // object-fit: cover
      lift = liftPx() * dpr;
      lift = Math.max(0, Math.min(lift, H - ih * S + .13 * ih * S));      // never lift so far that the top of his head is cut off
      ox = (W - iw * S) * .72; oy = (H - ih * S) - lift;  // object-position: 72% 100%, then lifted above the tapes
      return true;
    }
    /* the bottom of the picture (rails + city) can hide behind the black tapes or below the screen edge on laptops.
       This returns how many px to lift the picture so its bottom ends just above the tapes. */
    function liftPx(){
      var hero = document.querySelector('section.hero'), art = box.closest('.hero__art'), tp = document.querySelector('.tapes');
      if(!hero || !art) return 0;
      var top = 0, n = art;
      while(n && n !== hero){ top += n.offsetTop; n = n.offsetParent; }
      if(!n) return 0;
      var hr = hero.getBoundingClientRect();
      var tapesTop = tp ? tp.getBoundingClientRect().top - hr.top : hr.height;
      var limit = Math.min(innerHeight, tapesTop + PERSON.lift) - top;         // lowest point (inside the picture box) we want to see
      return Math.max(0, Math.min(box.offsetHeight * .35, box.offsetHeight - limit));
    }
    /* turn the white picture into black INK on a see-through background, so the page paper shows through
       (no white box, fits perfectly). If the browser blocks reading pixels (file://), we keep the old multiply blend. */
    function makeInk(){
      try{
        var c = document.createElement('canvas'); c.width = iw; c.height = ih;
        var x = c.getContext('2d'); x.drawImage(img, 0, 0);
        var d = x.getImageData(0, 0, iw, ih), p = d.data, i, a;
        for(i = 0; i < p.length; i += 4){ a = 255 - (p[i] * .3 + p[i+1] * .59 + p[i+2] * .11); a = a > 140 ? 255 : a * 1.25; p[i] = 14; p[i+1] = 14; p[i+2] = 16; p[i+3] = a > 255 ? 255 : a; }
        x.putImageData(d, 0, 0); src = c; cv.style.mixBlendMode = 'normal';
      }catch(e){ src = img; }
    }
    function draw(now){
      var t = now / 1000 * WIND.speed, i, step = 3 * dpr;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(src, 0, 0, iw, ih, ox, oy, iw * S, ih * S);          // the still picture

      /* THE BOY: everything above the hips (boy + cape) leans and breathes a little, the feet stay planted.
         We wipe that part of the canvas and draw it again, sheared (lean) and stretched (breath) around the hips. */
      var pv = oy + PERSON.hips * ih * S, bx = ox + PERSON.left * iw * S, bw = W - bx;
      var lean = PERSON.sway * (Math.sin(t * .9) + .4 * Math.sin(t * 2.1 + 1)), brt = PERSON.breathe * Math.sin(t * 1.7);
      ctx.save();
      ctx.clearRect(bx, 0, bw, pv);
      ctx.beginPath(); ctx.rect(bx, 0, bw, pv); ctx.clip();
      ctx.setTransform(1, 0, -lean, 1 + brt, lean * pv, -brt * pv);
      ctx.drawImage(src, 0, 0, iw, ih, ox, oy, iw * S, ih * S);

      /* HAIR: thin rows around the head ripple sideways */
      var hy0 = .16 * ih, hh = .10 * ih, hx0 = .50 * iw, hw = .20 * iw, hrh = step / S, HH = PERSON.hair * iw;
      for(var hyy = hy0; hyy < hy0 + hh; hyy += hrh){
        var hk = Math.sin((hyy - hy0) / hh * Math.PI), hdx = HH * hk * Math.sin(hyy / ih * 70 - t * 4.1);
        ctx.drawImage(src, hx0 - hdx, hyy, hw, hrh + .6 / S, ox + hx0 * S, oy + hyy * S, hw * S, step + .6);
      }

      /* COAT: thin vertical slices of the cape area slide up/down in a travelling wave, stronger toward the tip */
      var v0 = .40 * ih, sh = .39 * ih, sw = step / S, A = WIND.coat * ih;
      for(var sx = .58 * iw; sx < iw; sx += sw){
        var u = sx / iw, a = Math.min(1, Math.max(0, (u - .60) / .37)); a = a * a * (3 - 2 * a);
        var dy = A * a * (Math.sin(u * 16 - t * 3.2) + .45 * Math.sin(u * 31 - t * 5.3 + 1.1));
        ctx.drawImage(src, sx, v0 - dy, sw + .6 / S, sh, ox + sx * S, oy + v0 * S, step + .6, sh * S);
      }
      /* SCARF: thin horizontal slices sway sideways, stronger toward the loose end (top) */
      var x0 = .50 * iw, wx = .38 * iw, hs = .30 * ih, rh = step / S, B = WIND.scarf * iw;
      for(var sy = 0; sy < hs; sy += rh){
        var f = Math.pow(1 - sy / hs, 1.3), dx = B * f * Math.sin(sy / ih * 38 - t * 2.6);
        ctx.drawImage(src, x0 - dx, sy, wx, rh + .6 / S, ox + x0 * S, oy + sy * S, wx * S, step + .6);
      }
      ctx.restore();
    }
    function frame(now){
      if(!seen || document.hidden){ running = false; return; }
      draw(now); requestAnimationFrame(frame);
    }
    function go(){ if(!running && seen){ running = true; requestAnimationFrame(frame); } }

    function boot(){
      if(!layout()) return;
      makeInk();
      draw(performance.now()); box.setAttribute('data-ready', 'true'); ready = true;     // site CSS hides the plain <img> when data-ready=true
      setTimeout(function(){ box.classList.add('fx-wave'); }, 3200);                       // after the intro entrance: stop the whole-picture bobbing, only the cloth moves
      new IntersectionObserver(function(e){ seen = e[0].isIntersecting; if(seen) go(); }, { threshold: 0 }).observe(box);
      if(window.ResizeObserver) new ResizeObserver(function(){ if(layout()) draw(performance.now()); }).observe(box);
      else addEventListener('resize', function(){ if(layout()) draw(performance.now()); });
      document.addEventListener('visibilitychange', go);
      go();
    }
    if(img.complete && img.naturalWidth) boot(); else img.addEventListener('load', boot, { once:true });
  }

  /* =================================================================
     BOOKS DROP IN  ("Also on the shelf"): every time you scroll down to the shelf, the books fall from the top
     of the screen, land with a little bounce and settle.   (edit the numbers below)
     ================================================================= */
  var DROP = { duration: 1500, stagger: 140, spin: 28 };      // ms for one book | ms between books | tumble angle in degrees

  function shelfDrop(){
    var shelf = document.querySelector('.shelf');
    if(!shelf || !shelf.animate || !IO || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var books = [].slice.call(shelf.querySelectorAll('.tome__place'));
    if(!books.length) return;
    var anims = [];
    function wait(){ anims.forEach(function(a){ a.cancel(); }); shelf.classList.add('fx-shelf-wait'); }
    function play(){
      var fall = Math.max(300, shelf.getBoundingClientRect().top + 240);       // start above the top edge of the screen
      shelf.classList.remove('fx-shelf-wait');
      anims = books.map(function(b, i){
        var spin = (i % 2 ? 1 : -1) * DROP.spin * (.5 + Math.random() * .5), up = 12 + Math.random() * 12;
        return b.animate([
          { translate: '0 -' + fall + 'px', rotate: spin + 'deg',        opacity: 1, easing: 'cubic-bezier(.55,0,.95,.55)' },
          { translate: '0 0',               rotate: (-spin * .14) + 'deg', opacity: 1, offset: .56, easing: 'cubic-bezier(.2,.6,.4,1)' },
          { translate: '0 -' + up + 'px',   rotate: (spin * .07) + 'deg',  opacity: 1, offset: .70, easing: 'cubic-bezier(.55,0,.95,.55)' },
          { translate: '0 0',               rotate: '-1deg',               opacity: 1, offset: .82, easing: 'cubic-bezier(.2,.6,.4,1)' },
          { translate: '0 -4px',            rotate: '0deg',                opacity: 1, offset: .90, easing: 'cubic-bezier(.55,0,.95,.55)' },
          { translate: '0 0',               rotate: '0deg',                opacity: 1 }
        ], { duration: DROP.duration, delay: i * DROP.stagger, fill: 'backwards' });
      });
    }
    wait();
    new IntersectionObserver(function(e){
      if(e[0].isIntersecting) play(); else wait();
    }, { threshold: .25 }).observe(shelf);
    setTimeout(function(){ if(shelf.classList.contains('fx-shelf-wait') && shelf.getBoundingClientRect().top < innerHeight * .75) play(); }, 4000);   // failsafe
  }

  function streaks(){
    var hero = document.querySelector('section.hero'); if(!hero) return;
    var art = hero.querySelector('.hero__art'), box = document.createElement('div');
    box.className = 'fx-streaks'; box.setAttribute('aria-hidden', 'true');
    var html = '', i, r = function(a, b){ return a + Math.random() * (b - a); };
    for(i = 0; i < 8; i++)        // soft cloud wisps (big)
      html += '<i class="fx-wisp" style="top:' + r(6, 70).toFixed(1) + '%;width:' + r(30, 55).toFixed(0) + 'vw;height:' + r(3.5, 8).toFixed(1) + 'vw;--d:' + r(22, 45).toFixed(0) + 's;--o:' + r(.5, 1).toFixed(2) + ';animation-delay:-' + r(0, 45).toFixed(0) + 's"></i>';
    for(i = 0; i < 24; i++)       // thin flat wind lines (fast)
      html += '<i class="fx-cloud-line" style="top:' + r(5, 82).toFixed(1) + '%;width:' + r(14, 42).toFixed(0) + 'vw;height:' + (Math.random() < .3 ? 2 : 1) + 'px;--d:' + r(5, 12).toFixed(0) + 's;--o:' + r(.45, 1).toFixed(2) + ';animation-delay:-' + r(0, 12).toFixed(0) + 's"></i>';
    box.innerHTML = html;
    if(art && art.nextSibling) hero.insertBefore(box, art.nextSibling); else hero.appendChild(box);
  }

  function tapes(){
    var wrap = document.querySelector('.tapes'); if(!wrap) return;
    var a = wrap.querySelector('.tape--a'), b = wrap.querySelector('.tape--b');
    function enter(){
      if(!a || !b || !a.animate) return;
      var ease = 'cubic-bezier(.2,.85,.25,1)';
      a.animate([{ translate:'-118vw 0' }, { translate:'3vw 0', offset:.72 }, { translate:'0 0' }], { duration:1500, easing:ease, fill:'backwards' });
      b.animate([{ translate:'118vw 0' }, { translate:'-3vw 0', offset:.72 }, { translate:'0 0' }], { duration:1500, delay:180, easing:ease, fill:'backwards' });
    }
    if(document.documentElement.classList.contains('fx-intro')) addEventListener('fx:intro-release', function(){ setTimeout(enter, 450); }, { once:true });
    else enter();

    /* scroll: tapes cross more + marquee speeds up with scroll speed */
    var anims = [].map.call(wrap.querySelectorAll('.tape__track'), function(t){ return t.getAnimations()[0]; }).filter(Boolean);
    var lastY = scrollY, boost = 0, tick = false;
    function loop(){
      var y = scrollY, v = Math.abs(y - lastY); lastY = y;
      boost = Math.max(v, boost * .93);
      var rate = 1 + Math.min(9, boost / 14);
      anims.forEach(function(an){ an.playbackRate = rate; });
      var r = wrap.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height))) - .5;
      wrap.style.setProperty('--d', p.toFixed(3));
      if(boost > .3 || Math.abs(v) > 0) requestAnimationFrame(loop); else { tick = false; anims.forEach(function(an){ an.playbackRate = 1; }); }
    }
    addEventListener('scroll', function(){ if(!tick){ tick = true; requestAnimationFrame(loop); } }, { passive:true });
  }

  /* STACK: the hero stays STILL (pinned). The sections below slide up and cover it like a pile of pages. */
  function stack(){
    var hero = document.querySelector('section.hero'); if(!hero || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    function pin(){ hero.style.top = Math.min(0, innerHeight - hero.offsetHeight) + 'px'; }   // taller than the screen? pin its bottom
    pin(); addEventListener('resize', pin);
    hero.classList.add('fx-pinned');
    var paper = getComputedStyle(document.body).backgroundColor, first = true;
    for(var el = hero.nextElementSibling; el; el = el.nextElementSibling){
      if(el.classList.contains('tapes')) continue;                    // the tapes already float above everything
      el.classList.add('fx-cover');
      if(first){ el.classList.add('fx-first'); first = false; }
      var bg = getComputedStyle(el).backgroundColor;
      if(!bg || bg === 'transparent' || /rgba\(.*,\s*0\)$/.test(bg)) el.style.backgroundColor = paper;   // page must be solid to hide the hero
    }
  }

  /* =================================================================
     START
     ================================================================= */
  function start(){
    smoothScroll();                                       // always (unless the site's own smooth scroll exists)
    book();                                               // 3D book in the footer
    eyeScrub();                                           // eyelids follow the scroll
    cursor();                                             // red OPEN circle on cards
    fontGuard();
    trail();                                              // comet tail behind the mouse
    living(); streaks(); tapes(); stack();                // hero: flowing coat, cloud streaks, tapes, pages stack over hero
    shelfDrop();                                          // project books fall onto the shelf when you scroll to it
    if(window.__dkfx){ return; }                          // original animation engine is alive -> leave the rest to it
    root.classList.add('fx-fallback');                    // original reveal styles off: everything visible
    loopBand();                                           // endless text band (must run before scrollEffects)
    hero();
    reveals();
    scrollEffects();
    mouseEffects();
  }
  function go(){ setTimeout(start, 500); }
  if(document.readyState === 'complete') go(); else addEventListener('load', go);
})();