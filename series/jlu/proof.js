// Studio proofs, rendered with the same light and ink sizes as the individual files.
{
  const labels=[['普通','PAPER','#99caff'],['闪亮','GLITTER','#c0adff'],
    ['全息','HOLO','#ff9ee2'],['金色','GOLD','#ffda92']];
  function studio(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');g.imageSmoothingQuality='high';
    const bg=g.createLinearGradient(0,0,w*.7,h);
    bg.addColorStop(0,'#142740');bg.addColorStop(1,'#080f1d');
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    return g;
  }
  function text(g,s,x,y,font,color,align='left',space=0){
    g.font=font;g.fillStyle=color;g.textAlign=align;g.letterSpacing=space+'px';
    g.fillText(s,x,y);g.letterSpacing='0px';
  }
  function tile(g,x,y,size,id,tier,art=window.StickerArt){
    const light=g.createRadialGradient(x,y,0,x,y,size*.6);
    light.addColorStop(0,labels[tier][2]+'43');light.addColorStop(1,'#5288bf00');
    g.fillStyle=light;g.fillRect(x-size*.6,y-size*.6,size*1.2,size*1.2);
    g.save();
    g.shadowColor='#020814a8';g.shadowBlur=size*.044;g.shadowOffsetY=size*.043;
    const p=r.render(2048,id,tier,0,0,1,art);
    if(r.engine.lost())throw Error('Lost WebGL context during proofs');
    g.drawImage(p,x-size/2,y-size/2,size,size);
    g.restore();
  }
  function waves(g,x,y,width){
    g.save();g.translate(x,y);g.scale(width/1800,1);
    g.lineWidth=1.25;g.strokeStyle='#73c6ff2a';
    for(let i=0;i<22;i++){
      g.beginPath();g.moveTo(0,100+i*10);
      g.bezierCurveTo(515,-297+i*26,1250,391-i*14,1800,-120+i*12);
      g.stroke();
    }
    g.restore();
  }
  if(EDITIONS.palace){
    const scenes=[['地质宫',EDITIONS.palace.art],['清晏双湖',EDITIONS.lakes.art]];
    const hero=studio(1960,1770);
    waves(hero,0,441,1960);waves(hero,0,1265,1960);
    const sans='bold 40px "Microsoft YaHei UI",sans-serif';
    for(let i=0;i<2;i++){
      const x=600+i*884;
      text(hero,ROSTER[i].name,x,96,'bold 63px Arial','#f1f6ff','center');
    }
    hero.fillStyle='#9ccfff32';hero.fillRect(54,137,1852,2);hero.fillRect(54,946,1852,2);
    hero.fillStyle='#8fdcff';hero.fillRect(61,54,6,51);
    text(hero,'吉林大学',83,95,sans,'#effbff');
    const label=(g,name,x,y)=>{
      g.fillStyle='#8cdfef';g.fillRect(x,y-47,44,5);
      text(g,name,x,y+17,sans,'#f2f6ff');
    };
    for(let row=0;row<2;row++){
      const [name,art]=scenes[row],y=543+row*808;
      label(hero,name,60,y);
      for(let id=0;id<2;id++)tile(hero,600+884*id,y,734,id,row?0:2,art);
    }
    save(hero.canvas,'previews/overview');
    const sheet=studio(2460,2432);
    labels.forEach(([zh,en,tint],i)=>{
      const x=537+544*i;
      text(sheet,zh,x,75,'bold 34px "Microsoft YaHei UI",sans-serif','#eff7ff','center',2);
      text(sheet,en,x,110,'bold 22px Arial',tint,'center',3);
      sheet.fillStyle=tint;sheet.fillRect(x-44,140,88,4);
    });
    for(let row=0;row<4;row++){
      const id=row%2,[name,art]=scenes[row>>1],y=426+row*567;
      sheet.fillStyle='#c8e1ff27';sheet.fillRect(51,y-282,2350,1);
      text(sheet,name,64,y-19,'30px "Microsoft YaHei UI",sans-serif','#a5cde8');
      text(sheet,ROSTER[id].name,64,y+42,'bold 48px Arial','#f8fcff');
      for(let tier=0;tier<4;tier++)tile(sheet,537+tier*544,y,508,id,tier,art);
    }
    save(sheet.canvas,'previews/finishes');
  }else{
  const hero=studio(1920,1080);
  waves(hero,0,442,1920);
  [0,1].forEach(id=>{
    const x=503+914*id;
    tile(hero,x,490,850,id,2);
    text(hero,ROSTER[id].name,x,995,'bold 64px Arial','#edf7ff','center');
  });
  save(hero.canvas,'previews/holo');
  const board=studio(2440,1392);
  const cx=i=>506+i*542;
  board.fillStyle='#081321';board.fillRect(0,0,2440,146);
  board.fillStyle='#98d8ff';board.fillRect(56,48,6,56);
  text(board,'吉林大学',83,75,'bold 32px "Microsoft YaHei UI",sans-serif','#effaff','left',3);
  text(board,'清湖飞羽',84,110,'22px "Microsoft YaHei UI",sans-serif','#a5c7e2','left',4);
  labels.forEach(([zh,en,tint],i)=>{
    const x=cx(i);
    text(board,zh,x,72,'bold 33px "Microsoft YaHei UI",sans-serif','#f9fbff','center',2);
    text(board,en,x,108,'bold 21px Arial',tint,'center',3);
    board.fillStyle=tint;board.fillRect(x-40,142,80,4);
  });
  for(let id=0;id<2;id++){
    const y=453+id*610;
    if(id){board.fillStyle='#b0d2ff29';board.fillRect(48,y-305,2344,1)}
    text(board,ROSTER[id].name,56,y+13,'bold 49px Arial','#edf7ff');
    for(let j=0;j<4;j++){
      if(j){board.fillStyle='#cde5ff17';board.fillRect(cx(j)-271,y-224,1,448)}
      tile(board,cx(j),y,508,id,j);
    }
  }
  save(board.canvas,'previews/finishes');
  }
}
