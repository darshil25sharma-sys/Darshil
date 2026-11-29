/* =====================================================================
   fx-intro.js  -  cinematic intro
   Load it in <head> as a normal (NOT defer / async) script, BEFORE the
   site's own scripts:   <script src="fx/fx-intro.js"></script>

   Order of events:
     1. black screen at once, a red line grows
     2. "boot console" types lines + big counter 000 -> 100
     3. the name flashes with a glitch effect
     4. a red slash cuts the screen diagonally, both halves fly away
        -> the site's own hero animation starts at that moment

   Click anywhere / press Esc / press the Skip button to jump to step 4.
   >>> EDIT THE TEXTS IN THE CONFIG BLOCK <<<
   ===================================================================== */
(function(){
  'use strict';

  /* ---------------- CONFIG: change me ---------------- */
  var CONFIG = {
    name   : 'Darshil Sharma',
    role   : 'Full Stack Developer',
    kanji  : '始 まり',                 // small red text above the name
    bootLines: [                        // typed one by one. Use [ok] to colour a word red
      '> booting portfolio.exe',
      '> loading projects ........ [ok]',
      '> compiling ideas ......... [ok]',
      '> shipping mindset ........ [ok]',
      '> welcome.'
    ],
    showEveryTime: true,                // false = only once per browser session
    bootMs : 2700,                      // length of the boot phase
    nameMs : 1500                       // how long the name stays
  };
  /* --------------------------------------------------- */

  var root = document.documentElement;
  var reduce = false, seen = false;
  try{ reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  try{ seen = sessionStorage.getItem('fx-intro-seen') === '1'; }catch(e){}
  var forced = /[?&]intro=1/.test(location.search);
  if(reduce || (!CONFIG.showEveryTime && seen && !forced)) return;      // no intro at all

  var queued = null, finished = false, started = false;
  var realDispatch = window.dispatchEvent;

  /* hold back the site's own "dk:intro" event until our intro is over,
     so its hero animation is visible AFTER our curtain opens */
  window.dispatchEvent = function(ev){
    if(!finished && ev && ev.type === 'dk:intro'){ queued = ev; return true; }
    return realDispatch.call(this, ev);
  };

  root.classList.add('fx-intro');

  function release(){                    // let the site continue
    if(finished) return;
    finished = true;
    window.dispatchEvent = realDispatch;
    root.classList.remove('fx-intro');
    root.classList.remove('fx-intro-ready');
    root.classList.add('fx-hero-enter');
    if(queued){ try{ realDispatch.call(window, queued); }catch(e){} }
    root.removeAttribute('data-loading');                       // the site's own (stuck) loader state
    try{ realDispatch.call(window, new Event('fx:intro-release')); }catch(e){}
    try{ sessionStorage.setItem('fx-intro-seen','1'); }catch(e){}
    setTimeout(function(){ root.classList.remove('fx-hero-enter'); }, 4500);
  }
  /* safety net: never keep a visitor on a black screen */
  setTimeout(release, 12000);

  function build(){
    if(started) return; started = true;
    var el = document.createElement('div');
    el.className = 'fx-intro';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="fx-intro__half fx-intro__half--a"></div>' +
      '<div class="fx-intro__half fx-intro__half--b"></div>' +
      '<div class="fx-intro__fx"></div>' +
      '<svg class="fx-intro__slash" viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="100" y1="0" x2="0" y2="100"/></svg>' +
      '<div class="fx-intro__stage">' +
        '<pre class="fx-intro__console"></pre>' +
        '<div class="fx-intro__count"><span>000</span><small>%</small></div>' +
        '<div class="fx-intro__bar"><i></i></div>' +
        '<div class="fx-intro__name">' +
          '<span class="fx-intro__kanji">' + CONFIG.kanji + '</span>' +
          '<span class="fx-glitch" data-text="' + CONFIG.name.replace(' ', '\n') + '">' + CONFIG.name.replace(' ', '\n') + '</span>' +
          '<span class="fx-intro__role">' + CONFIG.role + '</span>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="fx-intro__skip">Skip &nearr;</button>';
    document.body.appendChild(el);
    root.classList.add('fx-intro-ready');

    var pre = el.querySelector('.fx-intro__console');
    var num = el.querySelector('.fx-intro__count span');
    var bar = el.querySelector('.fx-intro__bar i');
    var timers = [], raf = 0, out = false;
    function later(fn, ms){ var t = setTimeout(fn, ms); timers.push(t); return t; }

    /* --- step 2: typed console --- */
    var lineIdx = 0, charIdx = 0, text = '';
    function esc(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;'); }
    function paint(){ pre.innerHTML = esc(text).replace(/\[ok\]/g, '<span class="ok">[ok]</span>') + '<span class="cursor"></span>'; }
    (function type(){
      if(out || lineIdx >= CONFIG.bootLines.length){ paint(); return; }
      var line = CONFIG.bootLines[lineIdx];
      if(charIdx < line.length){ text += line.charAt(charIdx++); paint(); later(type, 18 + Math.random() * 22); }
      else { text += '\n'; lineIdx++; charIdx = 0; later(type, 140); }
    })();

    /* --- counter --- */
    var t0 = performance.now();
    (function count(now){
      if(out) return;
      var k = Math.min(1, (now - t0) / CONFIG.bootMs);
      var e = 1 - Math.pow(1 - k, 3);                       // ease-out
      var v = Math.round(e * 100);
      num.textContent = ('00' + v).slice(-3);
      bar.style.width = v + '%';
      if(k < 1) raf = requestAnimationFrame(count);
    })(t0);

    /* --- step 3: the name --- */
    later(function(){ if(!out) el.classList.add('is-name'); }, CONFIG.bootMs + 150);

    /* --- step 4: slash + split --- */
    function exit(){
      if(out) return; out = true;
      cancelAnimationFrame(raf);
      el.classList.add('is-name', 'is-slash');                // draws the red slash
      later(function(){
        el.classList.add('is-split');                         // halves fly apart
        release();                                            // hero animation starts now
      }, 420);
      later(function(){ el.parentNode && el.parentNode.removeChild(el); }, 420 + 1300);
    }
    later(exit, CONFIG.bootMs + 150 + CONFIG.nameMs);

    el.addEventListener('click', exit);
    el.querySelector('.fx-intro__skip').addEventListener('click', function(e){ e.stopPropagation(); exit(); });
    addEventListener('keydown', function(e){ if(e.key === 'Escape') exit(); });
  }

  /* build the overlay once the page can take it (after the framework has hydrated) */
  function go(){ setTimeout(build, 350); }
  if(document.readyState === 'complete') go(); else addEventListener('load', go);
  /* if the page is very slow, still start */
  setTimeout(function(){ if(document.body) build(); }, 4000);
})();