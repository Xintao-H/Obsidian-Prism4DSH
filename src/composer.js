// DSH adaptation, modified 2026-12-04. Optical stops and the home panel's mirror treatment come from prism-rim-canvas.js.
const prismRimStops = {
  default: ['0:#ffffff:0.24:#4285f4:0.5:#9b72cb:0.74:#ea4335:0.92:#fbbc04:1:#fbbc0400','0:#2563eb:0.32:#7c3aed:0.64:#ea4335:0.88:#d97706:1:#d9770600'],
  warm: ['0:#fff6eef2:0.26:#f6bd60:0.54:#f0a37e:0.82:#d97757:1:#d9775700','0:#9a3412:0.34:#c25934:0.68:#d97757:0.9:#d97706:1:#d9770600'],
  cobalt: ['0:#f0f9fff5:0.26:#7ce2ff:0.56:#4285f4:0.86:#1b49b2:1:#1b49b200','0:#1d4ed8:0.35:#2563eb:0.7:#0284c7:0.92:#38bdf8:1:#38bdf800'],
  iris: ['0:#f5f3fff2:0.26:#ddd6fe:0.56:#a58af8:0.86:#6d28d9:1:#6d28d900','0:#5b21b6:0.36:#7c3aed:0.7:#8b5cf6:0.92:#a855f7:1:#a855f700'],
  amber: ['0:#fffbebf2:0.26:#fde68a:0.56:#f2b84b:0.86:#d97706:1:#d9770600','0:#92400e:0.36:#b45309:0.7:#d97706:0.92:#f59e0b:1:#f59e0b00'],
  mono: ['0:#f8fafceb:0.28:#e2e8f0:0.6:#94a3b8:0.88:#64748b:1:#64748b00','0:#1e293b:0.36:#334155:0.7:#64748b:0.92:#94a3b8:1:#94a3b800']
};

function prismIsDark() {
  const theme = palette();
  return ['obsidian','warm'].includes(theme) || (theme === 'host' &&
    (document.documentElement.dataset.agCsTheme === 'dark' || getComputedStyle(document.documentElement).colorScheme === 'dark'));
}

const prismMirrorRim = [
  '0:rgba(255,255,255,.95):.24:rgba(232,240,252,.56):.54:rgba(186,202,228,.18):.85:rgba(148,168,198,.03):1:rgba(148,168,198,0)',
  '0:rgba(30,64,175,.52):.42:rgba(59,130,246,.2):1:rgba(59,130,246,0)'
];
const prismMirrorWash = [
  '0:rgba(238,245,255,.068):.42:rgba(206,224,250,.026):.8:rgba(180,202,238,.006):1:rgba(180,202,238,0)',
  '0:rgba(37,99,235,.042):.5:rgba(37,99,235,.014):1:rgba(37,99,235,0)'
];
function rimGradient(gradient, spec) {
  const stops=spec.split(':');
  for(let i=0;i<stops.length;i+=2) gradient.addColorStop(Number(stops[i]),stops[i+1]);
  return gradient;
}
function mirrorCursor(ctx,x,y,width,height,dark) {
  if(width*height>120000) return;
  const outside=Math.hypot(Math.max(-x,x-width,0),Math.max(-y,y-height,0));
  if(outside>=42) return;
  ctx.save();
  ctx.globalAlpha*=(1-outside/42)*(dark?1:.65);
  ctx.translate(x+3.2,y+4.2);
  ctx.fillStyle=rimGradient(ctx.createRadialGradient(2,3,0,2,3,26),dark
    ? '0:rgba(248,252,255,.135):.45:rgba(216,232,252,.05):1:rgba(200,220,250,0)'
    : '0:rgba(37,99,235,.065):1:rgba(37,99,235,0)');
  ctx.fillRect(-24,-23,52,52);
  const silhouette=new Path2D('M0 0L0 13.8L3.6 10.5L6.1 15.6L8 14.7L5.5 9.6L10.1 9.6Z');
  for(const [offset,scale,spec] of [
    [-.55,1.18,dark?'0:rgba(232,242,255,.055):.55:rgba(204,224,248,.024):1:rgba(180,205,238,0)':'0:rgba(15,23,42,.032):1:rgba(15,23,42,0)'],
    [0,1.04,dark?'0:rgba(252,254,255,.115):.45:rgba(222,235,252,.048):1:rgba(190,210,240,.006)':'0:rgba(15,23,42,.06):1:rgba(15,23,42,.004)']
  ]) {
    ctx.save();ctx.translate(offset,offset);ctx.scale(scale,scale);
    ctx.fillStyle=rimGradient(ctx.createLinearGradient(0,0,offset?8:7,offset?16:15),spec);
    ctx.fill(silhouette);ctx.restore();
  }
  ctx.restore();
}

function installSurfaceRim(card, options, mode) {
  const mirror=mode==='mirror';
  const region = card.closest('[data-conversation-content]') || card;
  const canvas = card.ownerDocument.createElement('canvas');
  canvas.className = 'ag-cs-prism-rim-cv '+(mirror?'prism-home-rim':'prism-composer-rim');
  canvas.setAttribute('aria-hidden','true');
  if(mirror) {
    card.setAttribute('data-ag-cs-prism-mirror','1');
    card.setAttribute('data-ag-cs-prism-cv','1');
  }
  card.append(canvas);
  const ctx = canvas.getContext('2d');
  const frameDue=createPrismFrameGate();
  let frame = 0, pointer = null, painted = false;
  let bounds=null,radius=10;
  function illuminate(detail) { card.dispatchEvent(new CustomEvent('prism-rim-light',{detail})); }
  function clear() {
    pointer = null;
    if (!painted) return;
    ctx?.clearRect(0,0,canvas.width,canvas.height);
    if(!mirror) illuminate(null);
    painted = false;
  }
  function draw(now) {
    frame = 0;
    if (!pointer || !ctx) return;
    if (!frameDue(now)) {frame=requestAnimationFrame(draw);return;}
    if (!bounds || card.hasAttribute('data-prism-composer-moving')) {
      bounds=canvas.getBoundingClientRect();
      radius=parseFloat(getComputedStyle(card).borderTopLeftRadius) || 10;
    }
    const x = pointer.clientX - bounds.left, y = pointer.clientY - bounds.top;
    if (x < -280 || x > bounds.width+280 || y < -280 || y > bounds.height+280 || bounds.width < 4) return clear();
    const dark = prismIsDark(), base = palette();
    const tone = Object.hasOwn(prismRimStops, options.accent) ? options.accent :
      ['warm','alabaster'].includes(base) ? 'warm' : 'default';
    const scale = (options.ambient ?? 100)/100;
    const dpr = Math.min(window.devicePixelRatio || 1,1.5);
    const w = Math.round(bounds.width*dpr), ht = Math.round(bounds.height*dpr);
    if (canvas.width !== w || canvas.height !== ht) { canvas.width = w; canvas.height = ht; }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,bounds.width,bounds.height);
    const variant=dark?0:1;
    ctx.globalAlpha = scale*(!mirror && tone === 'mono' ? .58 : 1);
    if (mirror) {
      ctx.save();
      ctx.beginPath();ctx.roundRect(0,0,bounds.width,bounds.height,radius);ctx.clip();
      ctx.fillStyle=rimGradient(ctx.createRadialGradient(x,y,0,x,y,210),prismMirrorWash[variant]);
      ctx.fillRect(0,0,bounds.width,bounds.height);
      mirrorCursor(ctx,x,y,bounds.width,bounds.height,dark);
      ctx.restore();
    }
    const inset=mirror ? 0.75 : 1;
    ctx.strokeStyle=rimGradient(ctx.createRadialGradient(x,y,0,x,y,240),(mirror?prismMirrorRim:prismRimStops[tone])[variant]);
    ctx.lineWidth=mirror?1.35:1.45;
    ctx.beginPath();ctx.roundRect(inset,inset,bounds.width-2*inset,bounds.height-2*inset,radius);ctx.stroke();
    painted = true;
    if(!mirror) {
      const strength = Math.max(0,1-Math.abs(y)/220)*scale*(tone === 'mono' ? .62 : 1);
      illuminate({active:strength > .015, localX:x, strength, toneKey:tone, dark});
    }
  }
  function move(event) {
    pointer = event;
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function measure() {
    bounds=null;
    if (pointer && !frame) frame = requestAnimationFrame(draw);
  }
  const resize = new ResizeObserver(measure);
  resize.observe(card);
  region.addEventListener('pointermove',move,{passive:true});
  region.addEventListener('pointerleave',clear);
  region.addEventListener('scroll',measure,true);
  card.addEventListener('prism-composer-settled',measure);
  window.addEventListener('blur',clear);
  return () => {
    cancelAnimationFrame(frame); clear(); resize.disconnect(); canvas.remove();
    if(mirror) {
      card.removeAttribute('data-ag-cs-prism-mirror');
      card.removeAttribute('data-ag-cs-prism-cv');
    }
    region.removeEventListener('pointermove',move);
    region.removeEventListener('pointerleave',clear);
    region.removeEventListener('scroll',measure,true);
    card.removeEventListener('prism-composer-settled',measure);
    window.removeEventListener('blur',clear);
  };
}

// Damped spring in CSS pixels and seconds. Keep its velocity when navigation changes direction.
function prismComposerSpring(from,to) {
  const displacement=from.box.map((start,i)=>start-to[i]);
  const sine=displacement.map((d,i)=>(14*d+(from.velocity?.[i] || 0))/10);
  return seconds=>{
    const decay=Math.exp(-14*seconds),cos=Math.cos(10*seconds),sin=Math.sin(10*seconds);
    const delta=displacement.map((d,i)=>decay*(d*cos+sine[i]*sin));
    return {box:to.map((end,i)=>end+delta[i]),velocity:delta.map((d,i)=>
      10*decay*(sine[i]*cos-displacement[i]*sin)-14*d)};
  };
}

// Keep the native editor at its destination width and scroll height throughout the spring.
// A compositor transform moves the shell; inverse transforms pin the real controls to its edges.
function animatePrismComposer(card,rect,poses,revealDraft,start,leavingHome) {
  const timing={duration:480,fill:'both'};
  const frames=poses.map(([cx,y,w,h])=>({
    x:cx-rect.left-rect.width/2,y:y-rect.top,sx:w/rect.width,sy:h/rect.height,
    trimX:Math.max(0,rect.width-w),trimY:Math.max(0,rect.height-h)
  }));
  const transforms=frames.map(f=>'translate('+f.x+'px,'+f.y+'px) scale('+f.sx+','+f.sy+')');
  const inverse=frames.map(f=>(1/f.sx)+' '+(1/f.sy));
  const resizing=frames.some(f=>Math.abs(f.sx-1)>.0001 || Math.abs(f.sy-1)>.0001);
  const controls=[];
  const editor=card.querySelector(':scope > [data-input-scroll]');
  const footer=card.querySelector('[data-slot="conversation.input.left"]')?.closest('[data-composer-card] > div');
  function collect(node,isFooter) {
    const bounds=node.getBoundingClientRect();
    if (!bounds.width || !bounds.height) {
      if (getComputedStyle(node).display==='contents') {
        for (const child of node.children) collect(child,isFooter);
      }
      return;
    }
    const right=isFooter && bounds.left+bounds.width/2>rect.left+rect.width/2;
    const anchorX=node.matches('.prism-companions') ? rect.left+rect.width/2 : right ? rect.right : rect.left;
    controls.push({node,origin:(anchorX-bounds.left)+'px '+((isFooter?rect.bottom:rect.top)-bounds.top)+'px'});
  }
  if (resizing) {
    for (const child of card.children) {
      if (child.matches('canvas,[data-composer-overlay]')) continue;
      if (child===footer) {
        for (const group of footer.children) collect(group,true);
      } else collect(child,false);
    }
  }
  const parts=controls.map(({node,origin})=>{
    const keys={scale:inverse,transformOrigin:[origin,origin]};
    if (node===editor) keys.clipPath=frames.map(f=>'inset(0 '+f.trimX+'px '+f.trimY+'px 0)');
    return node.animate(keys,timing);
  });
  const homeTools=card.closest('[data-composer-seat]')?.querySelector('[class*="_heroWorkspaceRow"]');
  if (homeTools) {
    // The home workspace picker sits above the shell. Keep that gap as the shell lifts through its old seat.
    parts.push(homeTools.animate({
      translate:frames.map(f=>(f.x+(1-f.sx)*rect.width/2)+'px '+f.y+'px'),
      opacity:leavingHome ? [1,0,0,0,0] : [0,.7,1,1,1]
    },timing));
  }
  const flight=card.animate({transform:transforms},{...timing,id:'prism-composer-spring'});
  if (start!==undefined) for (const animation of [flight,...parts]) animation.startTime=start;
  if (revealDraft && editor) {
    parts.push(editor.animate([{opacity:.45},{opacity:1}],{duration:160,easing:'ease-out'}));
  }
  return {flight,parts};
}

// A shared measurement survives DSH replacing the editor between the home and chat layouts.
function createPrismComposerMotion() {
  let previous=null,lastChat=null,departure=null;
  const boxOf=r=>[r.left+r.width/2,r.top,r.width,r.height];
  const sameBox=(a,b)=>a.every((value,i)=>Math.abs(value-b[i])<.75);
  function attach(card,root) {
    let flight=null,parts=[],sample,openFrame=0,replaying=false,leaving=false;
    const doc=card.ownerDocument;
    function stop(keepMomentum=false) {
      if (!flight) return;
      if (keepMomentum) Object.assign(previous,sample(Math.max(0,Math.min(480,flight.currentTime ?? 0))/1000));
      flight.cancel();
      for (const part of parts) part.cancel();
      parts=[];
      flight=null;
      card.removeAttribute('data-prism-composer-moving');
    }
    function play(rect,curve,to,reveal,start) {
      sample=curve;
      const poses=Array.from({length:25},(_,i)=>i===24 ? to : curve(i*.02).box);
      card.setAttribute('data-prism-composer-moving','');
      ({flight,parts}=animatePrismComposer(card,rect,poses,reveal,start,leaving));
      flight.onfinish=()=>{
        if (leaving) {leaving=false;departure=null;}
        stop();card.dispatchEvent(new Event('prism-composer-settled'));sync();
      };
    }
    // Commit the outgoing editor to the compositor before DSH mounts the transcript on the main thread.
    // Re-enter the native row action on the next frame. This also preserves the host's search result behaviour.
    function activate(event) {
      if (replaying || root.dataset.contentPhase!=='hero' || !card.isConnected || event.defaultPrevented ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const row=event.target.closest?.('[role="treeitem"][data-row-key^="session:"],[role="treeitem"][class*="_searchResultRow"]');
      if (!row || !row.closest('[data-slot="sidebar"]') || row.matches('[aria-selected="true"],[class*="_archived"]') ||
          event.target.closest('button,input,a,[contenteditable="true"],[role="button"]')) return;
      if (event.type==='keydown' ? (event.target!==row || !row.hasAttribute('tabindex') ||
          !['Enter',' '].includes(event.key) || event.repeat) : event.button!==0) return;
      cancelAnimationFrame(openFrame);
      stop(true);
      const rect=card.getBoundingClientRect(),box=boxOf(rect);
      if (!rect.width || !rect.height) return;
      const id=row.dataset.rowKey?.slice(8);
      const measured=lastChat && lastChat.w===root.clientWidth && lastChat.h===innerHeight;
      // Until DSH restores a new draft, move toward the normal chat dock at the current editor height.
      const [cx,y,w,h]=measured ? lastChat.box : box;
      const target=measured && id===lastChat.id ? lastChat.box :
        [cx,measured ? y+h-box[3] : y-14,w,box[3]];
      if (!previous?.velocity && sameBox(box,target)) return;
      event.preventDefault();event.stopPropagation();
      const from=previous?.velocity ? previous : {box,velocity:target.map((v,i)=>(v-box[i])*4)};
      const start=performance.now();
      departure={curve:prismComposerSpring(from,target),target,start,id};
      leaving=true;
      play(rect,departure.curve,target,false,start);
      openFrame=requestAnimationFrame(()=>{openFrame=requestAnimationFrame(()=>{
        replaying=true;
        try {row.click();} finally {replaying=false;openFrame=0;}
      });});
    }
    function sync() {
      const phase=root.dataset.contentPhase;
      if (phase!=='active' && phase!=='hero') return;
      if (!card.isConnected) return;
      if (leaving && phase==='hero') return;
      leaving=false;
      // Transform-only frames never resize the editor. A real resize can arrive mid-flight
      // when DSH restores a draft or the user adds a line; continue toward the new endpoint.
      if (flight && previous.phase===phase &&
          Math.abs(card.offsetWidth-previous.box[2])<1 && Math.abs(card.offsetHeight-previous.box[3])<1) return;
      stop(true);
      const rect=card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const to=boxOf(rect);
      let from=previous;
      let handoffTime;
      previous={phase,box:to};
      if (phase==='active') {
        const lead=departure;
        departure=null;
        lastChat={id:root.dataset.conversationSession,box:to,w:root.clientWidth,h:innerHeight};
        if (lead && (!lead.id || lead.id===lastChat.id)) {
          const now=performance.now(),elapsed=Math.max(0,now-lead.start);
          if (sameBox(lead.target,to) && elapsed<480) {
            play(rect,lead.curve,to,true,lead.start);
            return;
          }
          from={phase:'hero',...(elapsed<480 ? lead.curve(elapsed/1000) : {box:lead.target})};
          handoffTime=now;
        }
      }
      if (!from || (from.phase===phase && !from.velocity)) return;
      if (sameBox(from.box,to) && !from.velocity) return;
      play(rect,prismComposerSpring(from,to),to,from.phase!==phase && (!from.velocity || handoffTime!==undefined),handoffTime);
    }
    const changes=new MutationObserver(sync);
    changes.observe(root,{attributes:true,attributeFilter:['data-content-phase']});
    const size=new ResizeObserver(sync);
    size.observe(card);
    size.observe(root);
    const seat=card.closest('[data-composer-seat]');
    if (seat) size.observe(seat);
    doc.addEventListener('click',activate,true);
    doc.addEventListener('keydown',activate,true);
    // DSH mounts the toolbar before the home frame has inserted its dashboard and applied its gutters.
    // Take the destination after that React commit, before the next paint.
    queueMicrotask(()=>{if (card.isConnected) sync();});
    return ()=>{
      changes.disconnect();size.disconnect();
      doc.removeEventListener('click',activate,true);doc.removeEventListener('keydown',activate,true);
      cancelAnimationFrame(openFrame);
      stop(true);
    };
  }
  return {attach,reset(){previous=lastChat=departure=null;}};
}

function ComposerEffects({marker,options,reduced}) {
  React.useEffect(() => {
    const card = marker.current?.closest('[data-composer-card]');
    if (!card) return;
    if (options.rim !== false && options.ambient !== 0 && !reduced) return installSurfaceRim(card,options,'composer');
  },[marker,options.rim,options.ambient,options.accent,options.radius,options.theme,reduced]);
  return null;
}

