(function(){
  'use strict';
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root=document.documentElement;
  var coarse=window.matchMedia('(pointer:coarse)').matches;
  function motionOn(){return !reduce&&root.getAttribute('data-motion')!=='off';}
  function cssVar(n,f){var v=getComputedStyle(root).getPropertyValue(n).trim();return v||f;}

  /* ---- scroll progress bar ---- */
  function progress(){
    var bar=document.createElement('div');bar.className='fx-progress';bar.setAttribute('aria-hidden','true');
    document.body.appendChild(bar);
    var tick=false;
    function upd(){tick=false;var h=root.scrollHeight-innerHeight;bar.style.transform='scaleX('+(h>0?Math.min(1,scrollY/h):0)+')';}
    addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(upd);}},{passive:true});
    addEventListener('resize',upd);upd();
  }

  /* ---- cursor spotlight ---- */
  function spotlight(){
    if(coarse)return;
    var s=document.createElement('div');s.className='fx-spot';s.setAttribute('aria-hidden','true');
    document.body.appendChild(s);
    var x=innerWidth/2,y=innerHeight/2,cx=x,cy=y;
    addEventListener('mousemove',function(e){x=e.clientX;y=e.clientY;s.classList.add('is-on');},{passive:true});
    document.addEventListener('mouseleave',function(){s.classList.remove('is-on');});
    (function loop(){cx+=(x-cx)*.12;cy+=(y-cy)*.12;s.style.transform='translate3d('+cx+'px,'+cy+'px,0)';requestAnimationFrame(loop);})();
  }

  /* ---- hero: parallax + ink / ember particles ---- */
  function hero(){
    var h=document.querySelector('section.hero');
    if(!h||h.querySelector('.fx-hero-layer'))return;
    var layer=document.createElement('div');layer.className='fx-hero-layer';layer.setAttribute('aria-hidden','true');
    var glow=document.createElement('div');glow.className='fx-glow';
    var cv=document.createElement('canvas');cv.className='fx-canvas';
    layer.appendChild(glow);layer.appendChild(cv);h.appendChild(layer);
    requestAnimationFrame(function(){layer.classList.add('is-on');});

    var ctx=cv.getContext('2d');
    var W=0,H=0,dpr=1;
    function size(){var r=h.getBoundingClientRect();W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
    size();
    if('ResizeObserver' in window)new ResizeObserver(size).observe(h);else addEventListener('resize',size);

    var accent=cssVar('--accent','#b4101c'),accentHi=cssVar('--accent-hi','#ee3b47'),ink=cssVar('--ink','#0a0a0a');
    new MutationObserver(function(){accent=cssVar('--accent',accent);accentHi=cssVar('--accent-hi',accentHi);ink=cssVar('--ink',ink);})
      .observe(root,{attributes:true,attributeFilter:['data-theme']});

    var N=0,P=[];   /* N = number of floating dots. 0 = none (the mouse now leaves ink dots instead). Raise to e.g. 30 to bring them back */
    function spawn(p,init){
      var kind=Math.random();
      p.t=kind<.5?0:kind<.82?1:2; /* 0 ink fleck, 1 ember, 2 streak */
      p.x=W*(.38+Math.random()*.7);
      p.y=init?Math.random()*H:H*(.55+Math.random()*.5);
      p.r=p.t===1?1+Math.random()*2.2:p.t===0?1.5+Math.random()*4:1+Math.random()*1.4;
      p.vx=.25+Math.random()*.9;            /* wind pushes right, like the coat */
      p.vy=-(.15+Math.random()*.7);
      p.ph=Math.random()*6.283;p.sw=.4+Math.random()*1.2;
      p.rot=Math.random()*6.283;p.vr=(Math.random()-.5)*.04;
      p.life=0;p.max=360+Math.random()*420;
      return p;
    }
    for(var i=0;i<N;i++)P.push(spawn({},true));

    var mx=-9999,my=-9999,tx=0,ty=0,px=0,py=0;
    addEventListener('mousemove',function(e){
      var r=h.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;
      tx=(e.clientX/innerWidth-.5)*2;ty=(e.clientY/innerHeight-.5)*2;
    },{passive:true});
    document.addEventListener('mouseleave',function(){mx=my=-9999;tx=ty=0;});

    var vis=true,t0=performance.now();
    if('IntersectionObserver' in window)new IntersectionObserver(function(en){vis=en[0].isIntersecting;if(vis)requestAnimationFrame(frame);}).observe(h);
    document.addEventListener('visibilitychange',function(){if(!document.hidden&&vis)requestAnimationFrame(frame);});

    var living=h.querySelector('.living');
    function frame(now){
      if(!vis||document.hidden)return;
      requestAnimationFrame(frame);
      if(!motionOn()){ctx.clearRect(0,0,W,H);return;}
      var t=(now-t0)/1000;
      /* parallax on the figure */
      px+=(tx-px)*.06;py+=(ty-py)*.06;
      if(living){living.style.setProperty('--fx-x',(px*-14).toFixed(2)+'px');living.style.setProperty('--fx-y',(py*-8).toFixed(2)+'px');}
      ctx.clearRect(0,0,W,H);
      var gust=Math.sin(t*.6)*.5+.5; /* slow breathing wind */
      for(var i=0;i<P.length;i++){
        var p=P[i];p.life++;
        var dx=p.x-mx,dy=p.y-my,d2=dx*dx+dy*dy;
        if(d2<14400){var d=Math.sqrt(d2)||1,f=(120-d)/120;p.x+=dx/d*f*3.2;p.y+=dy/d*f*3.2;}
        p.x+=p.vx*(.7+gust*.9)+Math.sin(t*p.sw+p.ph)*.35;
        p.y+=p.vy+Math.cos(t*p.sw*.8+p.ph)*.25;
        p.rot+=p.vr;
        var k=p.life/p.max,a=k<.12?k/.12:k>.8?(1-k)/.2:1;
        if(k>=1||p.x>W+30||p.y<-30){spawn(p,false);continue;}
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);
        if(p.t===1){
          ctx.fillStyle=accentHi;
          ctx.globalAlpha=.3*a;ctx.beginPath();ctx.arc(0,0,p.r*3,0,6.283);ctx.fill();   /* glow (cheap) */
          ctx.globalAlpha=.9*a;ctx.beginPath();ctx.arc(0,0,p.r,0,6.283);ctx.fill();
        }else if(p.t===0){
          ctx.globalAlpha=.78*a;ctx.fillStyle=ink;
          ctx.beginPath();ctx.ellipse(0,0,p.r*1.5,p.r,0,0,6.283);ctx.fill();
        }else{
          ctx.globalAlpha=.55*a;ctx.strokeStyle=ink;ctx.lineWidth=p.r;ctx.lineCap='round';
          ctx.beginPath();ctx.moveTo(-14-gust*14,0);ctx.lineTo(0,0);ctx.stroke();
        }
        ctx.restore();
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---- reveal images/figures on scroll (outside hero) ---- */
  function reveals(){
    if(reduce||!('IntersectionObserver' in window))return;
    var els=[].slice.call(document.querySelectorAll('main figure, main picture:not(.living picture)')).filter(function(e){
      return !e.closest('.hero')&&!e.closest('.living')&&!e.closest('[data-intro]');
    });
    /* only elements still below the fold, so nothing flashes */
    els=els.filter(function(e){return e.getBoundingClientRect().top>innerHeight*.95;});
    var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('is-in');io.unobserve(x.target);}});},{threshold:.12});
    els.forEach(function(e){if(!e.style.translate){e.classList.add('fx-reveal');io.observe(e);}});
  }


  /* ---- 6. eye-opening animation for the "eyes" band ----
     Adds two eyelids on top of .statement__cut. When the band scrolls into
     view the class .fx-eye-open is added (CSS section 6 does the animation).
     Scrolling away removes the class, so it opens again next time.         */
  function eyes(){
    var box=document.querySelector('.statement__cut');
    if(!box||box.querySelector('.fx-lid'))return;
    ['top','bottom'].forEach(function(side){
      var lid=document.createElement('div');
      lid.className='fx-lid fx-lid--'+side;
      lid.setAttribute('aria-hidden','true');
      box.appendChild(lid);
    });
    var flash=document.createElement('div');
    flash.className='fx-eye-flash';flash.setAttribute('aria-hidden','true');
    box.appendChild(flash);
    if(!('IntersectionObserver' in window)||reduce){return;}
    new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting&&e.intersectionRatio>.3){box.classList.add('fx-eye-open');}
        else if(!e.isIntersecting){box.classList.remove('fx-eye-open');}
      });
    },{threshold:[0,.3]}).observe(box);
  }

  function start(){
    progress();   /* spotlight() removed: it slowed scrolling. Put it back here if you like it. */
    var tries=0;(function wait(){
      if(document.querySelector('section.hero .living__img')||tries++>40){hero();eyes();   /* reveals() disabled: the site already reveals pictures itself, ours doubled the delay */}
      else setTimeout(wait,150);
    })();
  }
  /* wait until the framework has finished hydrating so it never overwrites our nodes */
  function go(){setTimeout(start,900);}
  if(document.readyState==='complete')go();else addEventListener('load',go);
})();