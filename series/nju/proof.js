// Neutral angle contact prints, with all backdrops and shadows kept off the die.
{
  const labels=[['普通','PAPER','#ccb4ff'],['闪亮','GLITTER','#a5cbff'],
    ['全息','HOLO','#ffa6de'],['金色','GOLD','#ffd281']];
  function board(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');
    g.imageSmoothingQuality='high';
    const bg=g.createLinearGradient(0,0,w*.72,h);
    bg.addColorStop(0,'#27193a');bg.addColorStop(.59,'#171326');bg.addColorStop(1,'#100f1e');
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    return g;
  }
  function label(g,content,x,y,font,color,spacing=0,align='left'){
    g.textAlign=align;g.font=font;g.letterSpacing=spacing+'px';
    g.fillStyle=color;g.fillText(content,x,y);
  }
  function night(g,w,h,n){
    let s=1902;
    const pick=()=>((s=16807*s%2147483647)/2147483647);
    for(let i=0;i<n;i++){
      const x=pick()*w,y=pick()*h;
      g.fillStyle='rgba(232,214,255,'+(.15+pick()*.47)+')';
      g.beginPath();g.arc(x,y,.35+pick()*1.45,0,Math.PI*2);g.fill();
    }
    for(let i=0;i<4;i++){
      g.beginPath();
      g.ellipse(w*.51,h*.57,w*.74,h*(.2+.045*i),-.195,0,Math.PI*2);
      g.lineWidth=i===2?3:1.5;
      g.setLineDash(i===2?[3,12]:[]);g.strokeStyle='#e6c0ff22';g.stroke();
    }
    g.setLineDash([]);
  }
  function flare(g,x,y,n,color){
    g.save();g.translate(x,y);g.scale(n,n);g.fillStyle=color;
    g.fill(new Path2D('M0 -1Q.11 -.11 .81 0Q.11 .11 0 1Q-.11 .11 -.81 0Q-.11 -.11 0 -1Z'));
    g.restore();
  }
  function tile(g,x,y,n,t,id=0,art=StickerArt){
    const halo=g.createRadialGradient(x,y,5,x,y,n*.62);
    halo.addColorStop(0,labels[t][2]+'62');halo.addColorStop(1,labels[t][2]+'00');
    g.fillStyle=halo;g.fillRect(x-n*.62,y-n*.62,n*1.24,n*1.24);
    g.save();
    g.shadowOffsetY=n*.038;g.shadowBlur=n*.048;g.shadowColor='#05020cc4';
    g.drawImage(r.render(2048,id,t,0,0,1,art),x-n/2,y-n/2,n,n);
    if(r.engine.lost())throw Error('WebGL context lost during proofs');
    g.restore();
  }


  const sans='"Microsoft YaHei UI","Microsoft YaHei",sans-serif';
  function pairSheet(name,art){
    const w=2320,h=1300,g=board(w,h);
    night(g,w,h,480);
    const col=i=>488+i*516;
    g.fillStyle='#100d1f';g.fillRect(0,0,w,135);
    g.fillStyle='#dfc8ff31';g.fillRect(0,134,w,1.5);
    flare(g,57,52,21,'#d6acff');
    label(g,'南京大学',93,65,'bold 33px '+sans,'#fff9f1',3);
    label(g,name,94,104,'23px '+sans,'#cfb6ed',4);
    labels.forEach(([cn,en,color],i)=>{
      const x=col(i);
      label(g,cn,x,62,'bold 33px '+sans,'#fffaff',4,'center');
      label(g,en,x,103,'bold 22px Arial',color,3,'center');
      g.fillStyle=color;g.fillRect(x-41,131,82,4);
    });
    g.fillStyle='#e1caf228';g.fillRect(49,710,2222,1.5);
    for(let id=0;id<2;id++){
      const y=425+id*574;
      const {w:iw,h:ih,d}=INK[id],k=141/iw;
      g.save();g.translate(127-iw*k/2,y-ih*k/2-29);g.scale(k,k);
      g.fillStyle=g.strokeStyle='#e2caff';
      const mark=new Path2D(d);
      g.lineWidth=1.1/k;g.lineJoin='round';g.stroke(mark);g.fill(mark,'evenodd');g.restore();
      label(g,ROSTER[id].name,128,y+63,'bold 33px '+sans,'#fffaff',2,'center');
      for(let i=0;i<4;i++)tile(g,col(i),y,511,i,id,art);
    }
    save(g.canvas,art===EDITIONS.crest.art?'previews/nju-crest-finishes':'previews/nju-tower-pair-finishes');
  }
  if(EDITIONS.crest){
    const spread=board(1760,1050);
    night(spread,1760,1050,580);
    tile(spread,470,507,904,2,0,EDITIONS.crest.art);
    tile(spread,1290,507,904,2,1,EDITIONS.crest.art);
    save(spread.canvas,'previews/nju-crest-holo');
    pairSheet('校徽版',EDITIONS.crest.art);
    pairSheet('紫金星阙',EDITIONS.nju.art);
  }else{
    const spread=board(1920,1080);
    night(spread,1920,1080,690);
    for(const [x,y,s] of [[91,690,16],[1780,207,18],[980,335,7],[168,192,9],[829,929,14],[1880,612,11],[1112,91,8]]){
      flare(spread,x,y,s,'#ddc0ffcf');
    }
    tile(spread,501,528,914,0);
    tile(spread,1419,528,914,2);
    save(spread.canvas,'previews/holo');

    const g=board(2400,820);
    night(g,2400,820,350);
    g.fillStyle='#100d1f';g.fillRect(0,0,2400,103);
    g.fillStyle='#dfc8ff31';g.fillRect(0,102,2400,1.5);
    flare(g,73,50,25,'#d6acff');
    label(g,'南京大学',116,65,'bold 38px '+sans,'#fff9f1',4);
    label(g,'紫金星阙',325,63,'27px '+sans,'#cdb4ef',6);
    label(g,ROSTER[0].name,2345,65,'bold 34px '+sans,'#f9eeff',3,'right');
    labels.forEach(([cn,en,color],i)=>{
      const x=324+584*i;
      tile(g,x,420,572,i);
      label(g,cn,x-14,772,'bold 34px '+sans,'#fffaff',4,'right');
      label(g,en,x+9,771,'bold 25px Arial',color,3);
      if(i){g.fillStyle='#f4defa1e';g.fillRect(x-293,215,1.5,408)}
    });
    save(g.canvas,'previews/finishes');
  }
}
