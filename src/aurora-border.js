// Obsidian-Prism4DSH perimeter renderer, 2026-12-04. See NOTICE.
// Eight small canvases cover the perimeter. The four straight runs only need one
// colour sample per six CSS pixels along their length; corners retain their full resolution.
function createPrismAuroraBorder(host,getView) {
  const count=512,depth=36,depthSteps=depth*2,turn=Math.PI*2;
  const stops=[[94,234,212],[96,165,250],[167,139,250],[240,171,252]];
  const wrap=x=>x-Math.floor(x);
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const layer=document.createElement('div');
  layer.className='prism-aura-border';layer.hidden=true;layer.setAttribute('aria-hidden','true');
  const palette=new Uint8Array(count*3),gain=new Float32Array(count);
  const radial=new Float32Array(depthSteps),white=new Float32Array(depthSteps);
  const cornerGain=new Float32Array(count);
  const edgeX=new Float32Array(count),edgeY=new Float32Array(count),arrival=new Float32Array(count);
  let opening;
  let tiles=[],width=0,height=0,ratio=1,perimeter=0,bottomStart=0,radius=0;
  let running=false,began=0,ended=null,releasedAt=1,origin=0,clock=0,last=0,due=0;
  const cycleDistance=x=>Math.abs(wrap(x+.5)-.5);

  function tile(side,x,y,w,h,cols,rows,distanceAt) {
    const c=document.createElement('canvas');
    c.width=cols;c.height=rows;
    c.style.cssText='width:'+w+'px;height:'+h+'px;transform:translate('+x+'px,'+y+'px) rotate('+side*90+'deg)';
    const ctx=c.getContext('2d'),image=ctx.createImageData(cols,rows);
    const along=new Uint16Array(cols*rows),inward=new Uint8Array(cols*rows);
    for (let j=0,p=0;j<rows;j++) for(let i=0;i<cols;i++,p++) {
      const [s,d]=distanceAt((i+.5)*w/cols,(j+.5)*h/rows);
      along[p]=Math.floor(wrap(s/perimeter)*count);
      inward[p]=d<0 || d>=depth ? 255 : Math.min(depthSteps-1,Math.floor(d*2));
    }
    layer.append(c);
    tiles.push({ctx,image,along,inward});
  }
  function build() {
    layer.replaceChildren();tiles=[];
    const band=Math.min(depth,width/2,height/2);
    const panel=host.parentElement;
    radius=Math.min(band,Math.max(10,parseFloat(getComputedStyle(panel).borderTopLeftRadius)||16));
    const arc=radius*Math.PI/2,straight=[width-2*radius,height-2*radius];
    perimeter=2*(straight[0]+straight[1])+4*arc;
    let start=0;
    const corners=[];
    for(let side=0;side<4;side++){
      const base=start,length=side%2?height:width;
      const run=straight[side%2],end=base+run+arc;
      for(let i=Math.ceil(base*count/perimeter);i<count && i*perimeter/count<end;i++){
        const local=i*perimeter/count-base,angle=Math.max(0,local-run)/radius;
        const u=radius+Math.min(local,run)+radius*Math.sin(angle),v=radius*(1-Math.cos(angle));
        edgeX[i]=[u,width-v,width-u,v][side]/width;
        edgeY[i]=[v,u,height-v,height-u][side]/height;
      }
      if(side===2)bottomStart=base;
      corners.push(wrap((base-arc/2)/perimeter));
      const x=side===1||side===2?width:0,y=side>=2?height:0;
      const pixels=Math.max(1,Math.ceil(band*ratio));
      tile(side,x,y,band,band,pixels,pixels,(u,v)=>{
        if(u<radius && v<radius) return [base-radius*Math.atan2(radius-u,radius-v),radius-Math.hypot(radius-u,radius-v)];
        return u>=v ? [base+u-radius,v] : [base-arc-v+radius,u];
      });
      if(length>2*band) {
        const span=length-2*band;
        tile(side,x+[band,0,-band,0][side],y+[0,band,0,-band][side],span,band,
          Math.ceil(span/6),pixels,(u,v)=>[base+band+u-radius,v]);
      }
      start+=straight[side%2]+arc;
    }
    for(let i=0;i<count;i++){
      const away=Math.min(...corners.map(s=>cycleDistance(i/count-s)))*perimeter;
      cornerGain[i]=1+.12*(1-smooth((away-arc*.35)/12));
    }
  }
  function resize(w,h) {
    const scale=Math.min(2,window.devicePixelRatio||1);
    if(w===width && h===height && ratio===scale)return;
    width=w;height=h;ratio=scale;perimeter=0;opening=null;
  }
  function draw(now,busy,opt,wave) {
    const strength=prefs.edgeIntensity*opt.ambientIntensity;
    if(!width || !height || !strength || (!busy && !running && ended===null)){
      if(!layer.hidden)layer.hidden=true;
      running=false;ended=null;return;
    }
    if(busy===running && now+.2<due)return;
    const interval=1000/60;
    due=now-due>=interval ? now+interval : due+interval;
    if (!perimeter) build();
    if(wave && opening!==wave){
      opening=wave;
      for(let i=0;i<count;i++)arrival[i]=prismWaveArrival(edgeX[i],edgeY[i],wave.x);
    }
    if (layer.parentElement!==host.parentElement) host.after(layer);
    if(busy!==running){
      if(busy){
        const button=getView()?.querySelector('[data-composer-card] button[class*="_primary"]');
        const b=button?.getBoundingClientRect(),panel=host.getBoundingClientRect();
        const x=b ? (b.left+b.width/2-panel.left)*width/panel.width : width*.9;
        origin=wrap((bottomStart+width-radius-Math.min(width-radius,Math.max(radius,x)))/perimeter);
        began=wave?.start ?? now;ended=null;last=now;
      }else{ended=now;releasedAt=1-Math.pow(1-clamp((now-began)/600),3);}
      running=busy;
    }
    const tail=ended===null?0:clamp((now-ended)/800);
    if(tail===1){layer.hidden=true;ended=null;return;}
    if(layer.hidden)layer.hidden=false;
    const mode=opt.dark?'screen':'soft-light';
    if(layer.style.mixBlendMode!==mode)layer.style.mixBlendMode=mode;
    clock+=Math.max(0,now-last)*.001*prefs.edgeSpeed;last=now;
    const time=now*.001,colourPhase=time/9;
    const reach=running?1-Math.pow(1-clamp((now-began)/600),3):releasedAt;
    const collapse=smooth(tail/.55),fade=1-smooth((tail-.52)/.48);
    const amp=.55*strength*fade*(1+.12*Math.sin(turn*time/5))/(1.12*1.12);
    // Each crest speeds up and slows down independently. Bounded phase offsets keep
    // all three valleys open even on a task that runs for many minutes.
    const travel=.113*clock;
    const peaks=[travel+.033*Math.sin(.28*clock),travel+1/3+.045*Math.sin(.25*clock+2.1),
      travel+2/3+.037*Math.sin(.31*clock+4.2)];
    const widths=peaks.map((_,i)=>.093+.021*Math.sin(time*(.51+i*.09)+i)+.011*Math.sin(time*(.97+i*.06)+2*i));
    const catching=opening && opening.start===began && (ended ?? now)-began<1000;
    for(let i=0;i<count;i++){
      const s=i/count,colour=wrap(s-colourPhase)*4,index=Math.floor(colour),f=smooth(colour-index);
      const a=stops[index],b=stops[(index+1)%4];
      const r=a[0]+(b[0]-a[0])*f,g=a[1]+(b[1]-a[1])*f,bl=a[2]+(b[2]-a[2])*f;
      const l=.2126*r+.7152*g+.0722*bl,sat=opt.dark?1:.73;
      palette[3*i]=l+(r-l)*sat;palette[3*i+1]=l+(g-l)*sat;palette[3*i+2]=l+(bl-l)*sat;
      let crest=0;
      for(let p=0;p<3;p++)crest=Math.max(crest,smooth(1-cycleDistance(s-peaks[p])/widths[p]));
      let front=reach===1?1:smooth((reach*.515-cycleDistance(s-origin))/.015),catchLight=0;
      if(catching){
        const contact=(ended ?? now)-began-arrival[i];
        front=smooth((contact+52)/92);
        catchLight=.79*(1-smooth(Math.max(0,contact)/270));
      }
      // Keep the crest and its footprint fixed. Lower the light between passing crests.
      gain[i]=Math.min(140,255*amp*cornerGain[i]*Math.max(.13+.87*crest,catchLight)*front);
    }
    for(let j=0;j<depthSteps;j++){
      const d=(j+.5)/2;
      const halo=.14*(1-collapse)*Math.pow(clamp(1-d/(36-34*collapse)),2);
      const ribbon=.33*(1-collapse)*(1-smooth(d/(12-10*collapse)));
      const core=1-smooth((d-1.15)/.65);
      radial[j]=halo+ribbon+.53*core;
      white[j]=.90*core;
    }
    for(const {ctx,image,along,inward} of tiles){
      const data=image.data;
      for(let p=0,k=0;p<inward.length;p++,k+=4){
        const d=inward[p];
        if(d===255)continue;
        const s=along[p],ink=1-white[d],hi=white[d]*255;
        data[k]=palette[3*s]*ink+hi;data[k+1]=palette[3*s+1]*ink+hi;data[k+2]=palette[3*s+2]*ink+hi;
        data[k+3]=gain[s]*radial[d];
      }
      ctx.putImageData(image,0,0);
    }
  }
  return {resize,draw,dispose(){layer.remove();tiles=[];}};
}
