// Campus designs share hand-lettered type, autograph transforms and print inks.
(() => {
  'use strict';
  const {emblem,typeset}=window.jluLettering;
  const ink=window.INK,roster=window.ROSTER,PI=Math.PI;
  const path=p=>typeof p==='string'?new Path2D(p):p;
  const circle=(x,y,r)=>{const p=new Path2D();p.arc(x,y,r,0,2*PI);return p};
  const fill=(g,p,c)=>{g.fillStyle=c;g.fill(path(p),'evenodd')};
  const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const stroke=(g,p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke(path(p))};
  const arc=(cx,cy,r,a,b)=>{const p=new Path2D();p.arc(cx,cy,r,a*PI/180,b*PI/180);return p};
  function mirror(g,draw){
    g.save();draw(g);g.translate(1000,0);g.scale(-1,1);draw(g);g.restore();
  }
  function star(g,x,y,size,c){
    g.save();g.translate(x,y);g.scale(size,size);
    fill(g,'M0 -1Q.1 -.12 .82 0Q.1 .12 0 1Q-.1 .12 -.82 0Q-.1 -.12 0 -1Z',c);
    g.restore();
  }
  function school(cy,r,span,sx,sy){
    return typeset('JILIN UNIVERSITY',11,(x,w,width)=>new DOMMatrix().translate(500,cy)
      .rotate(span*x/width-(x>width*.46?1:0)).translate(0,-r).scale(sx,sy).translate(-w/2,-33));
  }
  const date=(y,sx,sy)=>typeset('1946',13,(x,w)=>new DOMMatrix().translate(500,y).scale(sx,sy).translate(x-w/2,-33));
  function title(y,w){
    const name=window.jluWordmark,p=new Path2D();
    p.addPath(path(name.d),new DOMMatrix().translate(500,y).scale(w/name.w).translate(-name.w/2,-name.h/2));
    return p;
  }
  function gradient(g,y1,y2,...stops){
    const ramp=g.createLinearGradient(0,y1,0,y2);
    stops.forEach((c,i)=>ramp.addColorStop(i/(stops.length-1),c));
    return ramp;
  }
  // Palette cube. Each corner is an ink, mixed by the finish at render time.
  const inks={D:'#000',W:'#f00',P:'#0f0',B:'#00f',A:'#ff0',R:'#f0f',J:'#0ff',H:'#fff'};
  const tools={...inks,path,circle,fill,stroke,arc,mirror,star,rect,gradient,school,date,title,PI};
  function edition(key,name,make){
    const {die,draw,border,layout}=make(tools);
    const pen=StickerPrint.make(ink.map((a,i)=>({...a,angle:i?-.049:-.035,maxHeight:layout.height[i],
        baseline:layout.base})),null,null,{span:layout.span,area:410000,mid:layout.mid});
    function plate(canvas,id,scale=1,overlay,offset){
      const g=canvas.getContext('2d'),u=canvas.width/1000;
      g.setTransform(u,0,0,u,0,0);g.clearRect(0,0,1000,1000);
      g.lineJoin=g.lineCap='round';
      for(const [w,c] of border)stroke(g,die,c,w);
      fill(g,die,inks.D);
      g.save();g.clip(die);draw(g,id);g.restore();
      StickerPrint.withOffset(g,offset,()=>autograph(g,id,scale));
    }
    function autograph(g,id,scale){
      const {x,y,k,angle}=pen.fits[id](scale);
      const sign=new Path2D();
      sign.addPath(pen.shapes[id],new DOMMatrix().translate(x,y).rotate(angle*180/PI).scale(k));
      const spread=id?6.3:5.9;
      g.save();g.translate(0,7);stroke(g,sign,inks.D,spread+27);fill(g,sign,inks.D);g.restore();
      stroke(g,sign,inks.D,spread+31);stroke(g,sign,inks.B,spread+27);
      stroke(g,sign,inks.D,spread+22);fill(g,sign,inks.D);
      stroke(g,sign,inks.P,spread);fill(g,sign,inks.P);
    }
    const art={plate,emblem,shapes:pen.shapes,fits:pen.fits,...window.campusFinish(key)};
    return {name:'吉林大学-'+name,first:'No1Ta',slogan:name+' · 吉林大学个人签名印花',roster,ink,art};
  }
  window.EDITIONS={palace:edition('palace','地质宫',window.jluPalace),lakes:edition('lakes','清晏双湖',window.jluLakes)};
  window.StickerArt=window.EDITIONS.palace.art;
})();
