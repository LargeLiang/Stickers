// Three measured views use the same angle and light across each row.
window.goldProof=(falcons,faze)=>{
  const c=document.createElement('canvas'),g=c.getContext('2d');
  const r=new StickerRenderer(document.createElement('canvas'));
  if(!r.engine.lost)throw Error('WebGL is required for the gold sheet');
  const left=310,step=576,top=267,row=560,margin=48,size=520;
  const W=c.width=left+3*step+margin,H=c.height=top+3*row+margin;
  g.imageSmoothingQuality='high';g.textBaseline='middle';
  const gold='#edc680',muted='#aaaeb8',ivory='#f8f4ea',rule='#dbd9cc26';
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  const label=(text,x,y,font,color=ivory,align='left')=>{
    g.font=font+' "Segoe UI","Microsoft YaHei UI",sans-serif';
    g.fillStyle=color;g.textAlign=align;g.fillText(text,x,y);
  };
  const heading=g.createLinearGradient(0,0,W,0);
  heading.addColorStop(0,'#101319');heading.addColorStop(.67,'#1e2024');heading.addColorStop(1,'#45331e');
  rect(0,0,W,H,'#101319');rect(0,0,W,178,heading);
  g.save();g.beginPath();g.rect(0,0,W,178);g.clip();g.translate(W-310,190);
  g.strokeStyle='#ffda9727';g.lineWidth=2;
  for(const radius of [142,150,254,266,331,337]){
    g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.stroke();
  }
  for(let i=0;i<12;i++){
    g.stroke(new Path2D('M0 0L-84 -318 Q-76 -233 0 -254 Q76 -233 84 -318 Z M0 0V-254'));
    g.rotate(Math.PI/6);
  }
  g.restore();
  rect(60,51,6,78,gold);
  label('科隆 2026',91,89,'800 68px');label('金色印花',476,93,'600 46px',gold);
  label('GOLD     /     COLOGNE  2026',W-65,91,'700 28px',ivory,'right');
  const pieces=[[falcons,0,'Falcons   /   L4rGE'],[faze,0,'FaZe Clan'],[faze,faze.roster.findIndex(o=>o.name==='feng'),'FaZe   /   feng']];
  pieces.forEach(([,id,t],i)=>{
    if(id<0)throw Error('Print missing from roster');
    label(t,left+step*(i+.5),223,'650 32px',ivory,'center');
  });
  label('光照与视角',64,223,'600 26px',muted);
  const views=[['仓库','正面',0,0,false,'#30343d'],['仓库','左转 18°',0,-18,false,'#26364d'],['室外','下俯 29°',-29,0,true,'#483526']];
  views.forEach(([title,caption,x,y,day,glow],i)=>{
    const cy=top+(i+.5)*row;
    rect(margin,cy-row/2,W-2*margin,1.5,rule);
    rect(65,cy-88,42,5,gold);
    label(title,62,cy-16,'700 44px');
    label(caption,64,cy+47,'500 30px',muted);
    pieces.forEach(([edition,id],j)=>{
      const cx=left+step*(j+.5);
      const bg=g.createRadialGradient(cx,cy,0,cx,cy,285);
      bg.addColorStop(0,glow);bg.addColorStop(1,'#10131900');
      rect(cx-285,cy-279,570,558,bg);
      const img=r.render(1536,id,3,x,y,1,edition.art,day);
      if(r.engine.lost())throw Error('Lost WebGL context');
      g.save();g.translate(cx,cy);g.scale(Math.cos(y*Math.PI/180),Math.cos(x*Math.PI/180));
      g.shadowColor='#000a';g.shadowBlur=18;g.shadowOffsetY=13;
      g.drawImage(img,-size/2,-size/2,size,size);g.restore();
    });
  });
  for(let i=0;i<3;i++)rect(left+i*step,top,1.5,H-top-margin,rule);
  rect(margin,H-margin,W-2*margin,1.5,rule);
  return c;
};
