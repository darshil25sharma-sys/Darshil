/* =====================================================================
   fx-landing.js  -  extra LANDING animations for the first screen (hero)
   They play ONCE, right after the intro curtain opens. The old effects
   (floating picture, ink trail, scroll effects ...) are not touched and
   keep running afterwards.

   Add ONE line at the very end of index.html, after the other fx scripts:
       <script src="fx/fx-landing.js" defer></script>

   Everything you may want to change is in the SETTINGS block below.
   ===================================================================== */
(function(){
  'use strict';

  /* ---------------- SETTINGS: change me ---------------- */
  var LAND = {
    nav        : true,    // top bar drops in piece by piece
    kanji      : true,    // the big 第一章 stamps onto the page
    eyebrowRule: true,    // red line before "Software Developer" draws itself
    nameWipe   : true,    // DARSHIL / SHARMA are revealed by an ink wipe
    speedLines : true,    // manga speed lines fly across the screen once
    lede       : true,    // "and I ship it." wipes in
    buttons    : true,    // the two buttons pop in
    meta       : true,    // Now / Stack / Status rows slide in
    speed      : 1        // 1 = normal, 1.5 = slower, 0.7 = faster
  };
  /* ------------------------------------------------------- */

  var root = document.documentElement;
  try{ if(matchMedia('(prefers-reduced-motion: reduce)').matches) return; }catch(e){}
  if(root.getAttribute('data-motion') === 'off') return;
  var hero = document.querySelector('section.hero');
  if(!hero || !hero.animate) return;

  var EASE_OUT  = 'cubic-bezier(.16,1,.3,1)';
  var EASE_BACK = 'cubic-bezier(.34,1.56,.64,1)';
  var ran = false;

  function all(sel, scope){ return [].slice.call((scope || document).querySelectorAll(sel)); }

  /* play(element, keyframes, delay in seconds, duration in seconds, easing) */
  function play(el, frames, delay, dur, ease, done){
    if(!el) return;
    var a = el.animate(frames, {
      duration: dur * 1000 * LAND.speed,
      delay: delay * 1000 * LAND.speed,
      easing: ease || EASE_OUT,
      fill: 'backwards'                      // hidden until its turn, then back to normal
    });
    if(done) a.onfinish = done;
  }

  function run(){
    if(ran) return; ran = true;

    /* 1. top bar: logo, links and menu button drop in one after another */
    if(LAND.nav){
      var bits = all('.topbar .brand').concat(all('.topbar__nav .navlink'), all('.topbar .menu-btn'));
      bits.forEach(function(el, i){
        play(el, [{ opacity:0, translate:'0 -28px' }, { opacity:1, translate:'0 0' }], .15 + i * .08, .8);
      });
    }

    /* 2. 第一章 stamps down like a hanko seal */
    if(LAND.kanji){
      play(hero.querySelector('.hero__mark .jp'),
        [{ opacity:0, scale:'2.8', rotate:'-10deg', filter:'blur(10px)' },
         { opacity:1, scale:'1',   rotate:'0deg',   filter:'blur(0)' }], .10, .9, EASE_BACK);
      play(hero.querySelector('.hero__mark .label'),
        [{ opacity:0, translate:'-14px 0' }, { opacity:1, translate:'0 0' }], .55, .7);
    }

    /* 3. the red line in front of "Software Developer" draws itself */
    if(LAND.eyebrowRule){
      var rule = hero.querySelector('.hero__eyebrow-rule');
      if(rule){
        rule.style.transformOrigin = 'left center';
        play(rule, [{ scale:'0 1' }, { scale:'1 1' }], .35, .9, EASE_OUT, function(){ rule.style.transformOrigin = ''; });
      }
      play(hero.querySelector('.hero__eyebrow'), [{ opacity:0 }, { opacity:1 }], .30, .8);
    }

    /* 4. the name: an ink wipe from left to right (the old "rise" still happens too) */
    if(LAND.nameWipe){
      all('.hero__title .hero__name:not(.hero__inkmask .hero__name) .hero__word').forEach(function(w, i){
        play(w,
          [{ clipPath:'inset(-25% 100% -25% -6%)', filter:'blur(7px)' },
           { clipPath:'inset(-25% -6% -25% -6%)',  filter:'blur(0)' }], .30 + i * .20, 1.05, 'cubic-bezier(.7,0,.2,1)');
      });
    }

/* 5. manga speed lines: thin ink streaks shoot across the screen once */
if(LAND.speedLines){
  var box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:3';
  var n = 9, finished = 0;
  for(var i = 0; i < n; i++){
    var ln = document.createElement('i');
    var h = 1 + Math.random() * 3, w = 28 + Math.random() * 40, top = 10 + Math.random() * 78;
    var red = i % 4 === 0;
    var peak = red ? .75 : .5;
    // base opacity is 0, so the line is invisible whenever it is not animating
    ln.style.cssText = 'position:absolute;left:0;top:' + top.toFixed(1) + '%;height:' + h.toFixed(1) + 'px;width:' + w.toFixed(0) +
      'vw;background:' + (red ? 'var(--accent,#b3151f)' : 'var(--ink,#0b0b0b)') + ';opacity:0';
    box.appendChild(ln);
    play(ln, [{ translate:'-60vw 0', opacity:0 }, { opacity:peak, offset:.2 }, { translate:'125vw 0', opacity:0 }],
      .05 + Math.random() * .55, .65 + Math.random() * .45, 'cubic-bezier(.5,0,.3,1)',
      function(){ if(++finished === n && box.parentNode) box.parentNode.removeChild(box); });
  }
  hero.appendChild(box);
  setTimeout(function(){ if(box.parentNode) box.parentNode.removeChild(box); }, 4000 * LAND.speed); // safety net
}

    /* 6. the line under the name: the red italic part wipes in last */
    if(LAND.lede){
      play(hero.querySelector('.hero__lede em'),
        [{ clipPath:'inset(-10% 100% -10% 0)' }, { clipPath:'inset(-10% 0 -10% 0)' }], 1.05, .9, 'cubic-bezier(.7,0,.2,1)');
    }

    /* 7. buttons pop in with a little overshoot */
    if(LAND.buttons){
      all('.hero__cta .btn').forEach(function(b, i){
        play(b, [{ opacity:0, scale:'.55' }, { opacity:1, scale:'1' }], 1.15 + i * .12, .7, EASE_BACK);
      });
    }

    /* 8. Now / Stack / Status rows are revealed one by one, the green dot pops */
    if(LAND.meta){
      all('.hero__meta > div').forEach(function(row, i){
        play(row, [{ clipPath:'inset(0 100% 0 0)', translate:'-18px 0' }, { clipPath:'inset(0 0 0 0)', translate:'0 0' }],
          1.25 + i * .16, .8, 'cubic-bezier(.7,0,.2,1)');
      });
      play(hero.querySelector('.hero__live'), [{ scale:'0' }, { scale:'1.9', offset:.6 }, { scale:'1' }], 1.9, .7, EASE_OUT);
    }
  }

  /* start when the intro curtain opens (or straight away if there is no intro) */
  if(root.classList.contains('fx-intro')){
    addEventListener('fx:intro-release', run, { once:true });
    setTimeout(run, 14000);                    // safety net
  } else {
    setTimeout(run, 150);
  }
})();