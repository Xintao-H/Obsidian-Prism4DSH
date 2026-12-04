// DSH horizon adaptation, modified 2026-12-04. Uses the original Prism optics and foreground frame clock.
function mountPrismHorizon(canvas, options, getView, getHomeAura, getSendWave) {
  const glow=rippleCore.mountBrandHorizonGlow(canvas,options);
  const host=canvas.parentElement;
  const chatHeight=convAura.CONV_AURA_HEIGHT_RATIO;
  const border=createPrismAuroraBorder(host,getView);
  let glint,lastWave;
  let home=Number(getView()?.dataset.contentPhase==='hero'), previous;
  let width=0, height=0, dpr=1, tallBacking;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>x*x*(3-2*x);
  const blend=(chat,hero,mix)=>chat+(hero-chat)*mix;
  function size(tall) {
    tallBacking=tall;
    glow.resize(width,Math.round(height*(tall?1:chatHeight)),tall?0.6:dpr);
  }
  function draw(sceneMs,opt) {
    const now=performance.now(), dt=previous===undefined?0:Math.min(100,now-previous);
    previous=now;
    const view=getView()?.dataset;
    const isHome=view?.contentPhase==='hero';
    const busy=!isHome && (view?.prismFieldState==='thinking' || view?.prismFieldState==='running');
    const oldHome=home;
    home=clamp(home+(isHome?dt:-dt)/780);
    const mix=ease(home);
    if (home!==oldHome || !canvas.style.transform)
      canvas.style.transform='scaleY('+(chatHeight+(1-chatHeight)*mix)+')';
    // Change the backing size only at the endpoints. Scaling the existing frame keeps the travel continuous.
    if (width && tallBacking!==(home>0)) size(home>0);
    if (mix) {
      const homeOpt=getHomeAura();
      opt.strength=blend(opt.strength,homeOpt?.strength ?? 1,mix);
      opt.reach=blend(opt.reach,homeOpt?.reach ?? rippleCore.DEFAULT_HORIZON_AURA.reach,mix);
      opt.prism*=1-mix;
      opt.surge*=1-mix;
      opt.speed=blend(opt.speed,1,mix);
    }
    const frame=document.timeline.currentTime ?? now;
    const wave=!opt.still && getSendWave(frame);
    if(wave) {
      const age=Math.max(0,frame-wave.start);
      if(wave!==lastWave && age<350) {
        lastWave=wave;
        if(!glint) {
          glint=document.createElement('span');glint.className='prism-send-glint';
          glint.setAttribute('aria-hidden','true');host.append(glint);
        }
        glint.style.left=(wave.x*100)+'%';
        const peak=(opt.dark ? .38 : .20)*opt.ambientIntensity;
        const animation=glint.animate([
          {opacity:0,transform:'translateX(-50%) scale(.28,.30)'},
          {offset:.23,opacity:peak,transform:'translateX(-50%) scale(.68,.68)'},
          {opacity:0,transform:'translateX(-50%) scale(1.35,1)'}
        ],{duration:350,easing:'ease-out'});
        animation.currentTime=age;
      }
      const lift=ease(clamp(age/80))*(1-ease(clamp((age-85)/340)));
      opt.strength+=((1-opt.strength)*lift);
      opt.reach+=((1-opt.reach)*lift*.72);
      opt.surge+=((1-opt.surge)*lift*.78);
    }
    border.draw(frame,busy,opt,wave);
    if (opt.still) glow.drawStaticSnapshot(sceneMs,opt);
    else glow.draw(sceneMs,opt);
  }
  return {...glow,draw,drawStaticSnapshot:draw,
    resize(w,h,ratio) {width=w;height=h;dpr=ratio;size(home>0);border.resize(w,h);},
    dispose() {glint?.remove();border.dispose();glow.dispose();}};
}
