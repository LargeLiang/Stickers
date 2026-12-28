// Keep the original outer shield, arc lettering and upper emblems.
// The cedar and book move up together to make room for the autograph.
(() => {
  'use strict';
  const D='#000',W='#f00',P='#0f0',A='#ff0',B='#00f',H='#fff';
  const emblem=NJU_EMBLEM;
  const edge=new Path2D(emblem.outline);
  const paths=Object.fromEntries(emblem.layers.map(l=>[l.name,{p:new Path2D(l.path),rule:l.fill}]));
  const stroke=(g,p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke(p)};
  const fill=(g,p,c,rule='evenodd')=>{g.fillStyle=c;g.fill(p,rule)};
  function pigment(g,key,color,spread=0){
    const {p,rule}=paths[key];
    fill(g,p,color,rule);
    if(spread)stroke(g,p,color,spread);
  }
  function field(g){
    g.save();
    g.translate(500,50);g.scale(900/emblem.height,900/emblem.height);g.translate(-emblem.width/2,0);
    stroke(g,edge,D,31);
    stroke(g,edge,W,20);
    stroke(g,edge,D,12);
    const purple=g.createLinearGradient(31,24,452,681);
    ['#0000fc','#0000ac','#0000f0','#000088','#0000e9'].forEach((c,i)=>purple.addColorStop(i/4,c));
    fill(g,edge,purple);
    // A shallow engraved fan stays within the field and behind the figures.
    g.save();g.clip(edge);
    g.translate(emblem.width/2,356);
    const ray=new Path2D('M0 0L-10 -474L9 -474Z');
    for(let i=0;i<92;i++){
      fill(g,ray,i%2?'#00ffff12':'#00ffff0a');g.rotate(Math.PI/46);
    }
    g.restore();
    pigment(g,'rim',W);
    stroke(g,edge,B,5);
    stroke(g,edge,A,2.4);
    for(const k of ['bixieL','seal','bixieR'])pigment(g,k,W);
    pigment(g,'english',H,1);
    stroke(g,paths.shield.p,D,15);
    stroke(g,paths.shield.p,W,10);
    stroke(g,paths.shield.p,B,7);
    pigment(g,'shield',H);
    // Engraved rays behind the tree, clipped to the porcelain plate.
    g.save();g.clip(paths.shield.p);
    g.translate(284,332);
    for(let i=-29;i<=29;i++){
      g.save();g.rotate(i*Math.PI/60);
      const l=i%3===0?130:94;
      fill(g,new Path2D('M0 0L-1.5 -'+l+'L1.5 -'+l+'Z'),'#0000ff1c');
      g.restore();
    }
    g.restore();
    g.save();
    g.translate(284,227);g.scale(.49,.49);g.translate(-284,-246);
    const enamel=g.createLinearGradient(155,260,420,492);
    enamel.addColorStop(0,B);enamel.addColorStop(.49,'#0000bb');enamel.addColorStop(1,B);
    pigment(g,'cedar',enamel);
    pigment(g,'book',enamel);
    g.restore();
    g.save();g.translate(0,20);
    pigment(g,'year',D,1.35);
    g.restore();
    g.restore();
  }

  const shapes=INK.map(i=>new Path2D(i.d));
  // Use the complete bounding box so detached marks are part of the fit.
  // H needs more vertical space per unit of width, D has a left-hand tail.
  const fits=INK.map(({w,h},id)=>(scale=1)=>{
    const width=(id?302:324)*scale,k=width/w,height=h*k;
    const x=(id?500:508)-width/2,y=(id?581:575)-height/2;
    return {x,y,k,angle:0,width,height,bottom:y+height};
  });
  function sign(g,id,scale){
    const {x,y,k}=fits[id](scale);
    const p=new Path2D();
    p.addPath(shapes[id],new DOMMatrix().translate(x,y).scale(k));
    g.save();g.translate(0,3.5);stroke(g,p,B,22);g.restore();
    stroke(g,p,D,21);fill(g,p,D);
    stroke(g,p,P,id?5:4);fill(g,p,P);
  }
  function plate(canvas,id,scale=1,overlay,offset){
    const g=canvas.getContext('2d'),u=canvas.width/1000;
    g.setTransform(u,0,0,u,0,0);g.clearRect(0,0,1000,1000);
    g.lineJoin=g.lineCap='round';
    field(g);
    StickerPrint.withOffset(g,offset,()=>sign(g,id,scale));
  }
  const art={plate,shapes,fits,...njuCrestFinish()};
  EDITIONS.nju.name='南京大学-紫金星阙';
  EDITIONS.crest={name:'南京大学-校徽版',operation:'Nanjing University',
    slogan:'南京大学校徽版 · 个人签名印花',first:ROSTER[1].name,roster:ROSTER,ink:INK,art};
  window.StickerArt=art;
})();
