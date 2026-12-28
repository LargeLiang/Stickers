// Shared die finishing, operation type and signature layout on a 1000-unit artboard.
(() => {
  'use strict';
  const dark='#000006',foil='#ff0000',ink='#00ff00';
  const glyphs={
    R:[86,'M0 0H68L84 16V48L68 61L86 94H56L39 64H26V94H0Z M26 21V44H53L58 39V26L53 21Z'],
    E:[77,'M0 0H77V21H26V36H69V56H26V73H77V94H0Z'],
    '-':[43,'M0 37H43V57H0Z'],
    I:[27,'M0 0H27V94H0Z'],
    G:[87,'M21 0H87V22H33L26 29V65L33 72H61V58H44V39H87V94H21L0 73V21Z'],
    N:[85,'M0 0H27L60 48V0H85V94H59L25 47V94H0Z'],
    T:[82,'M0 0H82V23H54V94H28V23H0Z'],
    D:[85,'M0 0H63L85 21V73L63 94H0Z M26 22V72H50L58 64V30L50 22Z'],
    O:[90,'M20 0H70L90 20V74L70 94H20L0 74V20Z M32 22L26 28V66L32 72H58L64 66V28L58 22Z']
  };
  const path=d=>typeof d==='string'?new Path2D(d):d;
  const fill=(g,p,c,rule='evenodd')=>{g.fillStyle=c;g.fill(path(p),rule)};
  const edge=(g,p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke(path(p))};
  const bar=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const banner=path('M135 665H865L928 716L906 810L812 866H188L94 810L72 716Z');
  const tail=path('M362 841L500 959L638 841Z');
  function lettering(name){
    const line=new Path2D(),tracking=name.length>7?10:22;
    let cursor=0;
    for(const ch of name.toUpperCase()){
      const [width,d]=glyphs[ch];
      line.addPath(path(d),new DOMMatrix().translate(cursor,0));
      cursor+=width+tracking;
    }
    return {line,width:cursor-tracking,span:name.length>7?677:585};
  }
  // Centring on the ink, with a weaker contribution from a long tail or stray dot.
  // Measure the actual rolled contours, not the poster's axis-aligned crop.
  function fit({w,h,d,angle=-.105,maxHeight=310,baseline=620,rule='evenodd'},shape,
               {span=646,area=146000,mid=500}={}){
    const cs=Math.cos(angle),sn=Math.sin(angle);
    const pts=d.match(/\d+/g).map(Number);
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(let j=0;j<pts.length;j+=2){
      const x=cs*pts[j]-sn*pts[j+1],y=sn*pts[j]+cs*pts[j+1];
      x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
    }
    const W=x1-x0,H=y1-y0;
    const mask=document.createElement('canvas'),s=214/Math.max(w,h);
    mask.width=Math.ceil(s*w);mask.height=Math.ceil(s*h);
    const g=mask.getContext('2d',{willReadFrequently:true});
    g.scale(s,s);g.fill(shape,rule);
    const alpha=g.getImageData(0,0,mask.width,mask.height).data;
    let mass=0,mx=0,my=0;
    for(let i=0;i<alpha.length/4;i++){
      const a=alpha[4*i+3]/255;
      mass+=a;mx+=a*(i%mask.width+.5);my+=a*(Math.floor(i/mask.width)+.5);
    }
    const coverage=mass/(s*s*W*H),density=Math.max(.87,Math.min(1.11,(.165/coverage)**.18));
    const size=Math.min(span/W,maxHeight/H,Math.sqrt(area/(W*H))*density);
    const cx=(mx*cs-my*sn)/(mass*s),cy=(mx*sn+my*cs)/(mass*s);
    const dx=.63*(x0+x1)*.5+.37*cx,dy=.62*(y0+y1)*.5+.38*cy;
    const extra=Math.max(.45,Math.min(3.4,4.6-16*coverage));
    return (scale=1)=>{
      const k=size*scale;
      const X=500-Math.max(-23,Math.min(23,k*(dx-(x0+x1)*.5)))-k*(x0+x1)*.5;
      const Y=Math.min(mid-dy*k,baseline-y1*k);
      return {angle,x:X,y:Y,k,extra,width:W*k,height:H*k,bottom:Y+y1*k};
    };
  }
  function dieEdge(g,p){
    g.lineCap='round';g.lineJoin='round';
    edge(g,p,dark,28);edge(g,p,foil,18);edge(g,p,dark,8);fill(g,p,dark);
  }
  function crest(g,p,top,scale){
    g.save();g.translate(500,top);g.scale(scale,scale);
    edge(g,p,dark,27/scale);edge(g,p,foil,15/scale);edge(g,p,dark,9/scale);
    g.fillStyle='#00f';g.fill(p);edge(g,p,'#00f',1.45/scale);
    g.restore();
  }
  function caption(g,text,y,width,height,color,center=500){
    g.save();
    g.font='bold 36px "Arial",sans-serif';g.textAlign='center';g.textBaseline='alphabetic';
    const lengths=Array.from(text,ch=>g.measureText(ch).width);
    const tracking=text.length>2?4:2;
    const extent=lengths.reduce((a,b)=>a+b,0)+tracking*(text.length-1);
    g.translate(center,y);g.scale(width/extent,height/26);g.fillStyle=color;
    let x=-extent/2;
    for(let i=0;i<text.length;i++){
      g.fillText(text[i],x+lengths[i]/2,0);x+=lengths[i]+tracking;
    }
    g.restore();
  }
  function nameplate(g,title,number){
    dieEdge(g,tail);
    fill(g,'M400 853H600L500 938Z M437 861H563L500 915Z',foil);
    fill(g,'M474 865H526L500 889Z',foil);
    dieEdge(g,banner);
    fill(g,'M108 804H892L810 852H190Z',foil);
    for(const side of [-1,1]){
      g.save();g.translate(500,0);g.scale(side,1);
      bar(g,237,687,67,3,foil);
      for(let j=0;j<3;j++){
        const x=310+j*13;
        fill(g,'M'+x+' 696l11 -16h7l-11 16Z',foil);
      }
      for(let j=0;j<2;j++){
        const y=726+j*29;
        fill(g,'M366 '+y+'l35 19 -4 18 -35 -19Z',foil);
      }
      bar(g,250,814,3,28,dark);
      g.restore();
    }
    caption(g,'CONTINGENCY CONTRACT',698,446,19,foil);
    g.save();
    g.translate(509-title.span/2,714);
    g.transform(title.span/title.width,0,-.19,.84,0,0);
    fill(g,title.line,foil);
    g.clip(title.line,'evenodd');
    bar(g,-1,59,title.width+2,2.4,dark);
    g.restore();
    caption(g,'EXPERIMENTAL OPERATION',839,456,22,dark);
    caption(g,'CC',840,39,23,dark,210);
    caption(g,number,840,34,23,dark,790);
  }
  // Measure actual ink once per plate, including the curves and detached marks.
  // Native fits also shift the baseline when the size changes.
  const measured=new WeakMap();
  function geometry(art,id,placement){
    if(!measured.has(art))measured.set(art,new Map());
    const cache=measured.get(art);
    if(!cache.has(id)){
      const {x,y,k,angle}=art.fits[id](1);
      const mask=document.createElement('canvas');
      mask.width=mask.height=500;
      const g=mask.getContext('2d');
      g.translate(x/2,y/2);g.rotate(angle);g.scale(k/2,k/2);
      g.fill(art.shapes[id],'evenodd');
      const pixels=g.getImageData(0,0,500,500).data;
      let left=500,right=0,top=500,bottom=0;
      for(let j=0;j<pixels.length;j+=4)if(pixels[j+3]){
        const px=j/4%500,py=Math.floor(j/2000);
        left=Math.min(left,px);right=Math.max(right,px+1);
        top=Math.min(top,py);bottom=Math.max(bottom,py+1);
      }
      cache.set(id,{x:(right+left-x)/k,y:(bottom+top-y)/k,w:(right-left)*2/k,h:(bottom-top)*2/k});
    }
    const bounds=cache.get(id);
    const {x,y,k}=art.fits[id](placement.scale??1);
    return {cx:x+bounds.x*k,cy:y+bounds.y*k,width:bounds.w*k,height:bounds.h*k};
  }
  // Translate in artboard units and rotate about the fitted ink centre.
  function withOffset(g,offset,draw){
    if(!offset || !(offset.x || offset.y || offset.rotation))return draw();
    g.save();
    g.translate(offset.x||0,offset.y||0);
    if(offset.rotation){
      g.translate(offset.cx,offset.cy);
      g.rotate(offset.rotation*Math.PI/180);
      g.translate(-offset.cx,-offset.cy);
    }
    try {draw()} finally {g.restore()}
  }
  function make(inkData,op,number,layout){
    const title=op&&lettering(op),shapes=inkData.map(o=>path(o.d));
    const fits=inkData.map((o,i)=>fit(o,shapes[i],layout));
    function finish(g,id,scale=1,offset){
      if(title)nameplate(g,title,number);
      withOffset(g,offset,()=>signature(g,id,scale));
    }
    function signature(g,id,scale){
      const {x,y,angle,k,extra}=fits[id](scale),p=shapes[id];
      const {rule,outlinePixels:px}=inkData[id];
      g.save();g.translate(x,y);g.rotate(angle);g.scale(k,k);
      g.lineCap=g.lineJoin='round';
      g.save();g.translate(0,7/k);edge(g,p,dark,25/k);fill(g,p,dark,rule);g.restore();
      edge(g,p,layout?.keyline||'#86000a',25/k);edge(g,p,dark,21/k);fill(g,p,dark,rule);
      // Limit the spread on detailed originals to about one output pixel:
      // fine joins survive at icon size, dry-brush gaps stay open in the print.
      const spread=(px?Math.min(2.7,px*1000/g.canvas.width):extra)+(layout?.weight||0);
      fill(g,p,ink,rule);edge(g,p,ink,spread/k);
      g.restore();
    }
    return {shapes,fits,finish};
  }
  window.StickerPrint={make,dieEdge,crest,withOffset,geometry};
})();

