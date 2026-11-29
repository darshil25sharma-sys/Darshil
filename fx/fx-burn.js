/* ===== Burning embers + flames (added). Edit CONFIG to tweak. ===== */
(function(){
  'use strict';
  /* ---------- CONFIG (change freely) ---------- */
  var CONFIG={
    contact:{                       /* the boy above the footer */
      selector:'.contact',
      art:'.contact__art',          /* the <picture> the flames follow */
      count:50, countMobile:24,
      /* where embers are born, as fractions of the picture (0-1) */
      zone:{x0:.02,x1:.62,y0:.62,y1:1.0},
      wind:1.1, rise:1.0,
      colors:['#ffd36a','#ff8a1f','#ff5a14','#e0261d'], ash:'#8a8a8a', ashChance:.25
    },
    services:{                      /* red section */
      selector:'.services',
      count:22, countMobile:12,
      zone:{x0:0,x1:1,y0:.8,y1:1.1},
      wind:.6, rise:1.1,
      colors:['#ffe29a','#ffb03a','#fff3d0'], ash:'#0a0a0a', ashChance:.45
    },
    statement:{                     /* "Full stack. No fluff." band */
      selector:'.statement',
      count:20, countMobile:10,
      zone:{x0:0,x1:1,y0:.7,y1:1.1},
      wind:.8, rise:.9,
      colors:['#ee3b47','#ff6a4a','#b4101c'], ash:'#d9d9d9', ashChance:.2
    }
  };
  /* ---------------------------------------- */
  var root=document.documentElement;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var on=function(){return !reduce&&root.getAttribute('data-motion')!=='off';};
  var engines=[],raf=0;

  function Engine(cfg,canvas,getBox){
    this.cfg=cfg;this.cv=canvas;this.ctx=canvas.getContext('2d');this.vis=false;this.P=[];this.get=getBox;
    this.resize();
  }
  Engine.prototype.resize=function(){
    var b=this.get(),dpr=1;
    this.W=b.w;this.H=b.h;this.cv.width=Math.max(1,b.w*dpr);this.cv.height=Math.max(1,b.h*dpr);
    this.ctx.setTransform(dpr,0,0,dpr,0,0);
    var n=this.W<700?this.cfg.countMobile:this.cfg.count;
    while(this.P.length<n)this.P.push(this.spawn({},true));
    this.P.length=n;
  };
  Engine.prototype.spawn=function(p,init){
    var c=this.cfg,z=c.zone,ash=Math.random()<c.ashChance;
    p.ash=ash;
    p.x=this.W*(z.x0+Math.random()*(z.x1-z.x0));
    p.y=this.H*(init?Math.random():(z.y0+Math.random()*(z.y1-z.y0)));
    p.r=ash?1.4+Math.random()*2.8:1.4+Math.random()*3;
    p.vy=-(.35+Math.random()*.9)*c.rise;
    p.vx=(.1+Math.random()*.6)*c.wind;
    p.ph=Math.random()*6.283;p.sw=.6+Math.random()*1.6;
    p.col=ash?c.ash:c.colors[(Math.random()*c.colors.length)|0];
    p.life=init?Math.random()*200:0;p.max=220+Math.random()*340;
    return p;
  };
  Engine.prototype.draw=function(t){
    var ctx=this.ctx,i,p,k,a;
    ctx.clearRect(0,0,this.W,this.H);
    ctx.globalCompositeOperation='source-over';
    for(i=0;i<this.P.length;i++){
      p=this.P[i];p.life++;
      p.x+=p.vx+Math.sin(t*p.sw+p.ph)*.5;
      p.y+=p.vy;
      k=p.life/p.max;
      if(k>=1||p.y<-20||p.x>this.W+20){this.spawn(p,false);continue;}
      a=k<.1?k/.1:k>.65?(1-k)/.35:1;
      if(!p.ash)a*=.65+.35*Math.sin(t*9+p.ph); /* flicker */
      ctx.globalAlpha=Math.max(0,a)*(p.ash?.55:.95);
      ctx.fillStyle=p.col;
      var rr=p.r*(1-k*.5);
      if(!p.ash){                                   /* cheap glow: a bigger, fainter circle behind */
        ctx.globalAlpha*=.35;ctx.beginPath();ctx.arc(p.x,p.y,rr*3,0,6.283);ctx.fill();
        ctx.globalAlpha=Math.max(0,a)*.95;
      }
      ctx.beginPath();ctx.arc(p.x,p.y,rr,0,6.283);ctx.fill();
    }
    ctx.globalAlpha=1;
  };

  function loop(now){
    raf=0;var any=false,t=now/1000;
    for(var i=0;i<engines.length;i++){
      var e=engines[i];
      if(e.vis&&!document.hidden){any=true;if(on())e.draw(t);}
    }
    if(any)raf=requestAnimationFrame(loop);
  }
  function kick(){if(!raf)raf=requestAnimationFrame(loop);}
  var io='IntersectionObserver' in window?new IntersectionObserver(function(en){
    en.forEach(function(x){x.target.__fxe.vis=x.isIntersecting;});kick();
  },{rootMargin:'100px'}):null;
  document.addEventListener('visibilitychange',kick);

  function register(host,eng,layer){
    host.__fxe=eng;engines.push(eng);
    if(io)io.observe(host);else{eng.vis=true;}
    requestAnimationFrame(function(){layer.classList.add('is-on');});
    kick();
    if('ResizeObserver' in window)new ResizeObserver(function(){eng.resize();}).observe(host);
  }

  function contact(){
    var cfg=CONFIG.contact,sec=document.querySelector(cfg.selector),art=sec&&sec.querySelector(cfg.art);
    if(!sec||!art||sec.querySelector('.fxb-layer'))return;
    var layer=document.createElement('div');layer.className='fxb-layer';layer.setAttribute('aria-hidden','true');
    ['body','roof','head'].forEach(function(n){var f=document.createElement('div');f.className='fxb-flame fxb-flame--'+n;layer.appendChild(f);});
    var cv=document.createElement('canvas');cv.className='fxb-canvas';layer.appendChild(cv);
    sec.appendChild(layer);
    function place(){layer.style.left=art.offsetLeft+'px';layer.style.top=art.offsetTop+'px';layer.style.width=art.offsetWidth+'px';layer.style.height=art.offsetHeight+'px';}
    place();
    var eng=new Engine(cfg,cv,function(){place();return{w:art.offsetWidth,h:art.offsetHeight};});
    /* observe the section (visibility + resize); host must be the section */
    register(sec,eng,layer);
    addEventListener('resize',place);
  }

  function embers(key){
    var cfg=CONFIG[key],sec=document.querySelector(cfg.selector);
    if(!sec||sec.querySelector('.fxb-embers'))return;
    var wrap=document.createElement('div');wrap.className='fxb-embers';wrap.setAttribute('aria-hidden','true');
    var cv=document.createElement('canvas');wrap.appendChild(cv);sec.appendChild(wrap);
    var eng=new Engine(cfg,cv,function(){return{w:sec.clientWidth,h:sec.clientHeight};});
    register(sec,eng,wrap);
  }

  /* pause CSS animations of big pictures while they are off-screen (saves CPU/GPU) */
  function pauseOffscreen(){
    if(!('IntersectionObserver' in window))return;
    var o=new IntersectionObserver(function(en){
      en.forEach(function(x){x.target.classList.toggle('fx-offscreen',!x.isIntersecting);});
    },{rootMargin:'150px'});
    [].forEach.call(document.querySelectorAll('.contact__art,.services__art,.fxb-layer,section.hero .living,.fx-hero-layer'),function(e){o.observe(e);});
  }

  function start(){
    var tries=0;(function wait(){
      if(document.querySelector('.contact__art img')||tries++>40){contact();embers('services');embers('statement');setTimeout(pauseOffscreen,400);}
      else setTimeout(wait,150);
    })();
  }
  function go(){setTimeout(start,1100);}
  if(document.readyState==='complete')go();else addEventListener('load',go);
})();
