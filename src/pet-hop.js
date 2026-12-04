// DSH model-menu choreography, 2026-11-28. Pixel art by the upstream Obsidian Prism contributors (see NOTICE).
// Four small pixel poses share one strip. During the hop the compositor moves it over the open menu.
function prismHopArt(el,id,width,height,direction) {
  const art=actors.mascotArt,mini=art.MINI_SPRITES[id];
  const strip=document.createElement('canvas');
  strip.width=width*4;strip.height=height;
  const ctx=strip.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(mini ? el : el.querySelector('canvas'),0,0,width,height);
  for (let pose=1;pose<=3;pose++) {
    ctx.save();
    ctx.translate(width*(pose+(direction<0?1:0)),0);
    if (direction<0) ctx.scale(-1,1);
    if (mini) {
      const sprite=pose===2 ? art.MINI_ANIM_FRAMES[id].trick : mini;
      const rows=sprite.rows.slice(),eyes=rows.findIndex(line=>line.includes('o'));
      if (eyes>=0) {
        // Look toward the landing, open the eyes in flight, and blink on impact.
        rows[eyes]=rows[eyes].replaceAll('o#',pose===1?'#o':pose===2?'eo':'ss');
      } else if (pose===3) {
        rows[1]=rows[1].replaceAll('g','G'); // The sunglasses lose their glint as the head dips.
      }
      rows[rows.length-1]=pose===2?'....##....##....':'..##.#....#.##..';
      const palette={...art.PALETTES[id],e:id==='wizard'?'#ebe6ff':'#ffebd7'};
      art.drawLayerSet(ctx,2,5,2,palette,[{...sprite,rows}]);
    } else {
      art.drawMainActor(ctx,id,['','wow','spinHop','idle'][pose],2,8,17,3,{
        glance:pose===1?1:0,blinkStage:pose===3?'closed':null
      });
    }
    ctx.restore();
  }
  return strip;
}

function animatePrismPetHops(stage,flights) {
  const layer=document.createElement('div');
  layer.className='prism-pet-flight-layer';
  layer.popover='manual';layer.inert=true;layer.setAttribute('aria-hidden','true');
  for (const {el,id,from,to,pixelWidth,pixelHeight} of flights) {
    const mini=!!el.dataset.miniCrab;
    const dx=from.left-to.left,dy=from.top-to.top,dist=Math.abs(dx),dir=dx<0?1:-1;
    const height=Math.min(66,Math.max(18,dist*.14+(id==='wizard'?25:id==='shades'?7:16)));
    const air=Math.sqrt(8*height/(mini?1450:1720))*1000;
    // Neighbours push off a few frames apart, while the card is already opening.
    const ahead=flights.filter(p=>dir*(p.to.left-p.from.left)>0 && dir*(p.from.left-from.left)>0).length;
    const brace=(id==='shades'?48:34)+Math.min(ahead,3)*16;
    const settle=136,total=brace+air+settle,contact=brace+air;
    const skid=Math.min(dist*.1,id==='shades'?9:4);
    const body=document.createElement('span'),shadow=document.createElement('i');
    body.dataset.prismFlier=id;shadow.className='prism-pet-flight-shadow';
    for (const part of [shadow,body]) {
      part.style.left=to.left+'px';part.style.top=to.top+'px';part.style.width=to.width+'px';
    }
    body.style.height=to.height+'px';
    shadow.style.top=to.top+to.height*(mini ? .84 : .94)+'px';
    body.style.transformOrigin=mini?'50% 80%':'50% 94%';
    const strip=prismHopArt(el,id,pixelWidth,pixelHeight,dir);
    body.append(strip);layer.append(shadow,body);
    el.setAttribute('data-prism-in-flight','');

    const path=[],shade=[];
    function frame(ms,x,y,lean,sx,sy,altitude=0) {
      const offset=ms/total;
      path.push({offset,translate:x+'px '+y+'px',rotate:(dir*lean)+'deg',scale:sx+' '+sy});
      shade.push({offset,translate:x+'px 0',scale:String(1-.42*altitude)+' 1',opacity:.48-.32*altitude});
    }
    frame(0,dx,dy,-2,1.045,.91);
    frame(brace*.68,dx-dir*2,dy,-5,1.11,.79);
    // Under constant gravity x advances uniformly and the feet trace a parabola.
    for (let i=0;i<=12;i++) {
      const t=i/12,altitude=4*t*(1-t);
      const x=(dx-dir*2)*(1-t)-dir*skid*t;
      frame(brace+air*t,x,dy*(1-t)-height*altitude,8-15*t,
        1-.065*(1-t),1+.14*(1-t),altitude);
    }
    frame(contact+22,-dir*skid*.42,0,-4,1.15,.75);
    frame(contact+64,-dir*skid*.08,mini?-2.8:-1.6,2,.98,1.055);
    frame(total,0,0,0,1,1);
    const timing={duration:total,fill:'both'};
    const flight=body.animate(path,{...timing,id:'prism-menu-hop'});
    const shadowMotion=shadow.animate(shade,timing);
    const poses=[[0,1],[brace+air*.06,2],[contact,3],[contact+85,0]];
    const expression=strip.animate(poses.map(([ms,n])=>({
      offset:ms/total,transform:'translateX('+(-n*pixelWidth)+'px)',easing:'steps(1,end)'
    })),timing);
    function land() {
      el.removeAttribute('data-prism-in-flight');
      body.remove();shadow.remove();
      shadowMotion.cancel();expression.cancel();
      if (!layer.childElementCount) layer.remove();
    }
    flight.finished.then(land,land);
  }
  stage.append(layer);layer.showPopover();
}
