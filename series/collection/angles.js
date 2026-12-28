// Contact sheet at the viewer's default light and signature scale.
(() => {
  'use strict';
  // [direction, rotateX (up), rotateY (right)] in degrees.
  const views=[
    ['正面',0,0],
    ['左转',0,-35],['右转',0,35],
    ['上仰',30,0],['下俯',-30,0],
    ['左上',18,-24],['右上',18,24],
    ['左下',-25,-42],['右下',-25,42]
  ];
  const finishes=[
    ['普通','PAPER','#97b9ff'],['闪亮','FOIL','#c4a6ff'],
    ['全息','HOLO','#ff9cdc'],['金色','GOLD','#ffcf73']
  ];
  const white='#f4f7f6',muted='#bbc9ca',line='#e4eff524';
  const sans='"Segoe UI", "Microsoft YaHei UI", sans-serif';
  const mono='"Consolas", monospace';
  const degrees=a=>(a<0?'−':a>0?'+':'')+Math.abs(a)+'°';

  window.makeAngles=({roster,art,ink,name})=>{
    const teamOnly=art.teamFor(0).teamOnly;
    const id=teamOnly?0:roster.findIndex(o=>o.name==='L4rGE');
    if(id<0)throw Error('Missing L4rGE signature');
    const club=art.teamFor(id),accent=club.accent;
    const [dark,headerTint,backlight]=club.faze
      ?['#100b0e','#530d1a','#421b26']
      :['#080e10','#114238','#263b3e'];
    const renderer=new StickerRenderer(document.createElement('canvas'));
    if(!renderer.engine.lost)throw Error('WebGL is required for angle proofs');
    const canvas=document.createElement('canvas');
    const margin=56,left=312,col=448,top=316,row=422,side=394;
    const W=canvas.width=left+4*col+margin;
    const H=canvas.height=top+row*views.length+margin;
    const g=canvas.getContext('2d');
    g.imageSmoothingQuality='high';
    g.textBaseline='middle';
    const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    function text(s,x,y,size,weight,color=white,font=sans,align='left'){
      g.textAlign=align;g.font=weight+' '+size+'px '+font;
      g.fillStyle=color;g.fillText(s,x,y);
    }
    function slash(x,y,w,h,color){
      g.save();g.translate(x,y);g.transform(1,0,-.38,1,0,0);
      box(-w/2,-h/2,w,h,color);g.restore();
    }
    function header(){
      const wash=g.createLinearGradient(0,220,W,0);
      wash.addColorStop(0,dark);wash.addColorStop(1,headerTint);
      box(0,0,W,220,wash);
      if(!teamOnly){
        g.save();g.beginPath();g.rect(0,0,W,220);g.clip();
        g.translate(1890,-93);g.scale(1.25,1.25);
        g.fillStyle=accent+'15';g.fill(club.emblem);g.restore();
      }
      for(let i=0;i<3;i++)slash(78+11*i,56,7,23,accent);
      text(club.name,125,56,27,700,accent);
      const title=club.faze?'2026 科隆 Major':name;
      text(title,65,142,70,800);
      const divider=65+g.measureText(title).width+53;
      slash(divider,142,5,60,accent);
      text(teamOnly?'战队印花 · 多角度检视':'多角度检视',divider+47,142,52,700);
      // A team-only plate carries the club silhouette in place of the signature.
      const {w,h,rule}=ink[id],scale=Math.min(390/w,128/h);
      g.save();g.translate(W-86-w*scale,110-h*scale/2);g.scale(scale,scale);
      g.fillStyle=white;g.fill(art.shapes[id],rule||'evenodd');g.restore();
      if(!teamOnly)text(roster[id].name,W-135-w*scale,111,36,700,accent,sans,'right');
      box(margin,220,W-2*margin,2,line);
      const count=[views,finishes].map(items=>String(items.length).padStart(2,'0')).join(' × ');
      text(count,83,268,26,600,muted,mono);
      finishes.forEach(([cn,en,c],i)=>{
        const x=left+col*i;
        slash(x+100,268,10,24,c);
        text(cn,x+126,268,31,700);text(en,x+212,269,27,600,c,mono);
      });
    }
    function direction(label,rx,ry,y){
      g.save();g.translate(109,y-49);
      g.beginPath();g.arc(0,0,30,0,Math.PI*2);
      g.strokeStyle=accent+'65';g.lineWidth=2;g.stroke();
      if(rx||ry){
        g.rotate(Math.atan2(-rx,ry));
        g.strokeStyle=accent;g.lineCap=g.lineJoin='round';g.lineWidth=4;
        g.stroke(new Path2D('M-14 0H15 M4 -11L15 0L4 11'));
      }else{
        g.beginPath();g.arc(0,0,8,0,Math.PI*2);g.fillStyle=accent;g.fill();
      }
      g.restore();
      text(label,164,y-49,38,700);
      for(const [j,title,value] of [[0,'水平',ry],[1,'俯仰',rx]]){
        text(title,84,y+25+39*j,24,500,muted);
        text(degrees(value),251,y+26+39*j,27,600,value?accent:muted,mono,'right');
      }
    }
    function print(tier,x,y,rx,ry){
      const image=renderer.render(1024,id,tier,rx,ry,1,art);
      if(renderer.engine.lost())throw Error('GPU context lost');
      const glow=g.createRadialGradient(x,y,0,x,y,row*.56);
      glow.addColorStop(0,backlight);glow.addColorStop(1,backlight+'00');
      box(x-col/2,y-row/2,col,row,glow);
      const a=rx*Math.PI/180,b=ry*Math.PI/180;
      g.save();
      // Orthographic projection of CSS rotateX(a) rotateY(b) on the z=0 plate.
      g.transform(Math.cos(b),Math.sin(a)*Math.sin(b),0,Math.cos(a),x,y);
      g.shadowColor='#000b';g.shadowBlur=17;g.shadowOffsetY=10;
      g.drawImage(image,-side/2,-side/2,side,side);
      g.restore();
    }
    box(0,0,W,H,dark);header();
    views.forEach(([label,rx,ry],i)=>{
      const y=top+(i+.5)*row;
      direction(label,rx,ry,y);
      finishes.forEach((_,tier)=>print(tier,left+col*(tier+.5),y,rx,ry));
    });
    for(let i=0;i<4;i++)box(left+i*col,top,1.5,H-top-margin,line);
    for(let i=0;i<=views.length;i++)box(margin,top+row*i,W-2*margin,1.5,line);
    box(margin,top,88,4,accent);
    return canvas;
  };
})();
