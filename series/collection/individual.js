// The Cologne strip and the two- and three-row sheets share column centers.
(() => {
  'use strict';
  const width=1840, step=451, top=68, rowHeight=484;
  const center=i=>width/2+(i-1.5)*step;
  const materials=[
    ['普通','PAPER','#89a2ff'],['闪亮','GLITTER','#c398ff'],
    ['全息','HOLO','#fa86e9'],['金色','GOLD','#ffd993']
  ];
  const rows=[
    ['re-ignition','#2e1e24','#181216','#f9554134'],
    ['indigo','#192432','#10141d','#769efa34'],
    ['cologne','#152b2a','#0c181a','#38daab34']
  ];
  const fazeRow=['cologne','#261419','#110d11','#ee1b3633'];
  const board=h=>{
    const c=document.createElement('canvas');c.width=width;c.height=h;
    return c.getContext('2d');
  };
  function header(g,foilLabel='GLITTER',faze=false){
    g.fillStyle=faze?'#100c10':'#0c0f14';g.fillRect(0,0,width,top);
    materials.forEach(([title,en,tint],i)=>{
      const label=i===1?foilLabel:en;
      const x=center(i)-(label==='GLITTER / FOIL'?30:0);
      g.save();g.translate(x-81,34);g.rotate(Math.PI/4);
      g.fillStyle=tint;g.fillRect(-5,-5,10,10);g.restore();
      g.fillStyle='#f3f5f6';g.font='bold 24px "Microsoft YaHei UI",sans-serif';
      g.fillText(title,x-62,43);
      g.fillStyle=tint;g.font='bold 20px "Consolas",monospace';
      g.fillText(label,x+6,42);
    });
  }
  function paint(g,renderer,id,row,y=top+row*rowHeight){
    const faze=row===2&&EDITIONS.cologne.art.teamFor(id).faze;
    const [key,from,to,glint]=faze?fazeRow:rows[row];
    const grad=g.createLinearGradient(0,y,0,y+488);
    grad.addColorStop(0,from);grad.addColorStop(1,to);
    g.fillStyle=grad;g.fillRect(0,y,width,488);
    g.fillStyle=faze?'#ff30474d':'#ffffff17';g.fillRect(0,y,width,1);
    for(let i=0;i<4;i++){
      const x=center(i);
      const glow=g.createRadialGradient(x,y+248,0,x,y+248,260);
      glow.addColorStop(0,glint);glow.addColorStop(1,'#ffffff00');
      g.fillStyle=glow;g.fillRect(x-225,y,450,480);
      if(i){g.fillStyle='#f8ffff12';g.fillRect(x-step/2,y+52,1,380)}
      const c=renderer.render(1536,id,i,0,0,1,EDITIONS[key].art);
      if(renderer.engine.lost())throw Error('Print renderer lost its context');
      g.save();g.imageSmoothingQuality='high';
      g.shadowColor='#0009';g.shadowBlur=17;g.shadowOffsetY=13;
      g.drawImage(c,x-213,y+33,426,426);g.restore();
    }
  }
  window.cologneStrip=(id,renderer)=>{
    if(!renderer.engine.lost)throw Error('WebGL is required for the reference finishes');
    const g=board(top+rowHeight+4);
    header(g,'FOIL',EDITIONS.cologne.art.teamFor(id).faze);paint(g,renderer,id,2,top);
    return g.canvas;
  };
  window.personalSheets=(id,renderer,withCologne=true)=>{
    if(!renderer.engine.lost)throw Error('WebGL is required for the reference finishes');
    const g=board(1040);
    header(g);paint(g,renderer,id,0);paint(g,renderer,id,1);
    if(!withCologne)return [g.canvas];
    const extra=board(1524);
    extra.drawImage(g.canvas,0,0);
    header(extra,'GLITTER / FOIL');paint(extra,renderer,id,2);
    return [g.canvas,extra.canvas];
  };
})();
