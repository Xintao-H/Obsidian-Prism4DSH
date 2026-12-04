// Obsidian-Prism4DSH character texture, 2026-12-04. See NOTICE.
// Milliseconds from the bottom horizon to a point in pane coordinates (y=0 is the top).
// The wings spread quickly along the bottom and the middle of the rising arc leads its tips.
function prismWaveArrival(x,y,origin) {
  const rise=1-y, across=Math.abs(x-origin);
  return 38+565*rise+152*across*(1-.75*rise)+62*rise*(.5-x)*(.5-x)*4;
}
const prismWeaveCycle=Float32Array.from({length:256},(_,i)=>Math.cos(i*Math.PI/128));
const prismWeaveDark=[112,220,236],prismWeaveLight=[56,89,146];
function createPrismGlyphWeave(columns,rows) {
  const cells=columns*rows;
  const grain=new Float32Array(cells),curl=new Uint8Array(cells),weight=new Float32Array(cells);
  const arrival=new Float32Array(cells),hue=new Uint8Array(cells);
  let lastWave,age,drift,scale,activity;
  for(let row=0,cell=0;row<rows;row++) for(let col=0;col<columns;col++,cell++){
    const x=(col+.5)/columns,y=(row+.5)/rows;
    const crease=Math.sin(7*x+4*y)+.55*Math.sin(11*y-4*x);
    grain[cell]=256*(2.7*y+1.2*x+.38*crease+.035*Math.sin(39*x+14*y));
    curl[cell]=Math.round(40*crease+86*x+68*y)&255;
    weight[cell]=.46+.34*Math.abs(2*x-1)+.20*y*y;
    hue[cell]=Math.round(1+6*x+.9*Math.sin(3*y+.7*crease));
  }
  return {
    frame(palette,now) {
      const wave=palette.sendWave;
      if(wave && wave!==lastWave) {
        for(let row=0,cell=0;row<rows;row++) for(let col=0;col<columns;col++,cell++)
          arrival[cell]=prismWaveArrival((col+.5)/columns,(row+.5)/rows,wave.x);
      }
      lastWave=wave;age=wave?now-wave.start:-1;
      drift=(now%12000)*256/12000;
      scale=(palette.alphaScale ?? 1)*(palette.ambientIntensity ?? 1)*(palette.dark===false ? .74 : 1);
      activity=palette.glyphGain ?? 1;
      palette.wave=palette.dark===false?prismWeaveLight:prismWeaveDark;
    },
    shade(data,cell,height) {
      // Signed water displacement turns fibres first one way, then back as the ripple passes.
      const bend=prismWeaveCycle[(curl[cell]+drift)&255]*31+height*205;
      const ridge=Math.max(0,prismWeaveCycle[(grain[cell]+bend-drift)&255]);
      const nap=ridge*ridge*ridge*weight[cell];
      const distance=age<0?1:Math.abs(age-arrival[cell])/89;
      const crest=distance>=1?0:(1-distance*distance)**2;
      const shine=scale*(.14*nap*activity+crest*(.24+.30*nap)*weight[cell]);
      const at=cell*4;
      data[at+1]=Math.min(255,data[at+1]+Math.round(255*shine));
      data[at+2]=Math.max(data[at+2],Math.round(175*nap+crest*(222-158*nap)));
      if (!data[at+3]) data[at+3]=(Math.round(Math.min(1,.70*nap+.86*crest)*7)<<5)|hue[cell];
    }
  };
}
