// 紫金星阙. Paths are in a 1000 unit square, registered to the axis of the tower.
(() => {
  'use strict';
  const D='#000',W='#f00',P='#0f0',A='#ff0',B='#00f',R='#f0f',J='#0ff',H='#fff';
  const PI=Math.PI;
  const path=s=>typeof s==='string'?new Path2D(s):s;
  const line=(g,p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke(path(p))};
  const fill=(g,p,c)=>{g.fillStyle=c;g.fill(path(p),'evenodd')};
  const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const ring=(x,y,r)=>{const p=new Path2D();p.arc(x,y,r,0,2*PI);return p};
  function pair(g,draw){
    g.save();draw();g.restore();
    g.save();g.translate(1000,0);g.scale(-1,1);draw();g.restore();
  }
  function tint(g,y0,y1,...cols){
    const r=g.createLinearGradient(0,y0,0,y1);
    cols.forEach((s,i)=>r.addColorStop(i/(cols.length-1),s));
    return r;
  }
  function flare(g,x,y,r,c){
    g.save();g.translate(x,y);g.scale(r,r);
    fill(g,'M0 -1 Q.11 -.11 .82 0Q.11 .11 0 1Q-.11 .11 -.82 0Q-.11 -.11 0 -1Z',c);
    g.restore();
  }
  function fit(mark,x,y,w){
    const p=new Path2D();
    p.addPath(path(mark.path),new DOMMatrix().translate(x,y).scale(w/mark.width).translate(-mark.width/2,-mark.height/2));
    return p;
  }
  const wordmark=fit(NJU_WORDMARK,500,738,404);
  const beast=fit(NJU_BIXIE,204,744,104);
  const die=path(`M76 467A424 424 0 0 1 924 467Q924 530 894 628L928 612
    L908 799L887 805L884 832Q702 847 500 954Q298 847 116 832L113 805L92 799L72 612L106 628Q76 530 76 467Z`);
  const glass=path('M151 467A349 349 0 0 1 849 467Q850 581 810 676H190Q150 581 151 467Z');
  const cover=path('M72 612 C220 679 364 591 500 658C636 591 780 679 928 612L908 799 Q865 822 738 829Q593 828 500 848Q407 828 262 829Q135 822 92 799Z');
  function inscription(g){
    const name='NANJING UNIVERSITY',gap=5.5;
    g.save();
    g.font='bold 54px Georgia,"Times New Roman",serif';
    g.textAlign='center';g.textBaseline='alphabetic';
    const widths=Array.from(name,c=>c===' '?35:g.measureText(c).width);
    const total=widths.reduce((a,n)=>a+n+gap,-gap),angle=118*PI/180;
    let u=-total/2;
    g.fillStyle=H;
    for(let i=0;i<name.length;i++){
      g.save();g.translate(500,467);
      g.rotate(angle*(u+widths[i]*.5)/total);g.translate(0,-382);
      g.scale(382*angle/total,.96);g.fillText(name[i],0,18);
      g.restore();u+=widths[i]+gap;
    }
    g.restore();
  }
  function frame(g){
    const ellipse=ring(500,467,410);
    fill(g,ellipse,tint(g,35,460,'#000057',D,'#000080'));
    line(g,ellipse,A,4);
    line(g,ring(500,467,356),W,4);
    line(g,ring(500,467,349),A,3);
    inscription(g);
    pair(g,()=>{
      flare(g,151,301,23,A);
      line(g,'M139 331Q112 409 119 463',W,2);
      fill(g,'M130 358Q107 467 148 543Q120 453 130 358Z',A);
    });
  }
  function sky(g){
    const twilight=g.createRadialGradient(500,428,54,500,442,332);
    twilight.addColorStop(0,'#00ccff');twilight.addColorStop(.38,'#0033ff');
    twilight.addColorStop(.68,B);twilight.addColorStop(1,'#000046');
    fill(g,glass,twilight);
    // Copper meridians, altitude ticks and the thin arc of a shooting star.
    for(const rad of [134,149,223,310,323,335])line(g,ring(500,449,rad),'#ff00004b',rad===323?2.6:1.6);
    g.save();g.translate(500,449);
    for(let i=-34;i<=34;i++){
      g.save();g.rotate(i*PI/72);
      const major=i%4===0;
      line(g,major?'M0 -324V-298':'M0 -324V-315',major?A:W,major?2.9:1.6);
      g.restore();
    }
    g.restore();
    fill(g,'M202 367Q305 243 465 191Q302 251 202 367Z',W);
    fill(g,'M538 326Q688 238 901 259Q673 244 538 326Z',J);
    let s=1902;
    const next=()=>((s=16807*s%2147483647)/2147483647);
    for(let i=0;i<110;i++)fill(g,ring(170+next()*660,111+next()*240,.6+next()*2.45),i%5?W:A);
    for(const [x,y,s] of [[311,264,24],[361,215,10],[256,314,11],[389,184,8],[682,237,20],[634,194,9],[750,279,11],[607,290,12]]){
      flare(g,x,y,s,s>14?A:H);
    }
    pair(g,()=>{
      fill(g,'M160 357L305 346L285 337Q325 329 352 340Q360 318 388 325Q398 309 430 309L452 355Z','#4400ff');
      line(g,'M283 338H330M353 320H405M370 313H411',W,2.3);
    });
  }
  // The cross-gabled roof, three upper windows and balustrade are based on
  // the front elevation at https://historymuseum.nju.edu.cn/info/1201/10711.htm .
  function building(g,id){
    const side=path('M260 345H740Q754 394 840 413Q766 428 680 428H320Q234 428 160 413Q246 394 260 345Z');
    rect(g,175,418,650,200,'#000036');
    pair(g,()=>{
      for(let i=0;i<5;i++){
        const x=217+i*40;
        rect(g,x,452,23,51,J);
        rect(g,x+4,456,15,45,D);
        rect(g,x+6,461,11,25,i%2?W:A);
        rect(g,x+10,458,3,41,D);
        rect(g,x,497,23,5,B);
      }
      rect(g,166,425,255,13,D);rect(g,195,427,227,4,A);
    });
    line(g,side,D,13);fill(g,side,tint(g,343,419,J,'#0046ff','#00003b'));
    pair(g,()=>{
      for(let i=0;i<18;i++){
        const x=263+9.25*i;
        line(g,'M'+x+' 351q-5 38 -27 70',D,3.1);
      }
      fill(g,'M259 349Q228 408 168 412L229 419Z',J);
      line(g,'M236 414L262 351 M253 356Q222 409 167 414Q255 427 426 424',W,4);
      line(g,'M258 350L248 331L259 329L268 341H424',D,12);
      line(g,'M259 349L251 333H257L267 341H417',A,4.5);
    });
    // The H overline ends at the centre of the tower. Keep all three
    // window lights above it without moving the adjacent roof ridges.
    g.save();
    if(id){g.translate(0,152);g.scale(1,.82);g.translate(0,-152)}
    rect(g,406,238,188,316,D);
    rect(g,414,241,172,270,tint(g,238,490,'#0028fa','#000041','#000089'));
    // Projecting piers and an engraved hanging ivy motif.
    pair(g,()=>{
      rect(g,415,252,7,152,J);rect(g,425,253,5,126,'#0000a1');
      for(let row=0;row<8;row++){
        const x=412+(row%2)*7,y=307+row*13;
        fill(g,'M'+x+' '+y+'l11 4l4 -3l2 7l-5 9l-8 -4Z',row%2?B:J);
        if(row<4)fill(g,'M'+(x+18)+' '+y+'l10 4l3 -3v9l-5 6l-6 -4Z',J);
      }
    });
    for(let i=-1;i<=1;i++){
      const x=500+i*38;
      rect(g,x-16,260,32,52,D);
      rect(g,x-12,265,24,44,W);rect(g,x-9,268,18,40,A);
      rect(g,x-9,270,7,12,H);rect(g,x-9,289,7,17,H);
      rect(g,x-2,266,4,44,D);rect(g,x-11,283,22,5,D);
      rect(g,x-13,354,26,46,D);rect(g,x-9,359,18,32,J);
      rect(g,x-2,357,4,39,D);rect(g,x-10,369,20,5,D);
    }
    rect(g,434,308,132,24,D);rect(g,438,309,124,5,H);
    for(let i=0;i<=10;i++)rect(g,439+i*11.4,313,7,12,W);
    rect(g,434,325,132,6,H);
    fill(g,'M434 331H566L555 339H445Z',J);
    rect(g,425,247,150,11,D);
    for(let i=0;i<6;i++){
      const x=414+i*32;
      fill(g,'M'+x+' 239h13l-3 16h-7Z',A);
    }
    const roof=path(`M379 218Q414 222 440 209L436 187L451 192L493 163L500 152
      L507 163L549 192L564 187L560 209Q586 222 621 218L604 244Q500 255 396 244Z`);
    line(g,roof,D,14);fill(g,roof,B);line(g,roof,H,5);
    fill(g,'M439 223L500 176L561 223Z',D);
    line(g,'M404 223L438 217L500 170L562 217L596 223',A,5.6);
    line(g,'M453 216L500 181L547 216',W,3.6);
    for(let i=-12;i<=12;i++){
      const x=500+i*9;
      const y=224-(i*i*.028);
      line(g,'M'+x+' '+y+'l'+(-i*.48)+' 13',J,4.6);
    }
    line(g,'M385 226Q500 237 615 226',W,3);
    line(g,'M396 241Q500 250 604 241',A,5);
    const redStar=path('M500 181L508 201L530 202L513 216L519 237L500 224L481 237L487 216L470 202L492 201Z');
    line(g,redStar,D,9);line(g,redStar,H,4);fill(g,redStar,R);
    g.restore();
  }
  function cedar(g,x,y,k){
    g.save();g.translate(x,y);g.scale(k,k);
    fill(g,'M-3 4L-9 270H11L3 4Z',D);
    for(let i=0;i<7;i++){
      g.save();g.translate(0,[0,38,66,94,132,159,187][i]);
      g.scale([.27,.48,.56,.77,.88,1,1.16][i],i===0?1:.9);
      const needles=path(`M0 0Q-13 30 -40 44L-26 43L-66 69L-47 68Q-70 82 -101 90
        Q-57 99 -19 84L-27 94L0 85L27 94L19 84Q57 99 101 90Q70 82 47 68L66 69L26 43L40 44Q13 30 0 0Z`);
      line(g,needles,W,6);fill(g,needles,D);
      fill(g,'M0 16L-7 53L-29 60L-7 60L-41 76L-74 88L-29 82L0 67L24 78L12 64L43 69L6 51Z',B);
      line(g,'M0 12L-11 42L-28 50M-9 56L-23 68L-52 78M8 43L27 54',J,4);
      g.restore();
    }
    g.restore();
  }
  function grounds(g){
    pair(g,()=>{
      cedar(g,224,326,.73);cedar(g,150,320,.94);
    });
    const shade=tint(g,429,667,'#00000000','#000045d6','#000061',D);
    g.save();g.globalAlpha=.77;rect(g,70,429,860,254,shade);g.restore();
    // Terraces leading back to the entrance.
    for(let i=0;i<7;i++){
      const u=48+i*i*4.4,y=517+12*i+i*i;
      line(g,'M'+(500-u)+' '+y+'H'+(500+u),'#0042ff',2.8);
    }
    pair(g,()=>{
      fill(g,'M93 571C183 651 267 591 445 567Q336 599 309 649L90 667Z',B);
      fill(g,'M97 601Q193 653 397 580Q306 615 282 645L114 655Z',J);
      fill(g,'M192 663C311 647 370 579 453 562Q360 610 349 660Z','#0075ff');
      line(g,'M97 587Q168 636 280 610M237 650L361 597M219 649L248 636',W,3);
      line(g,'M330 645L441 575M391 640L451 574',J,3.5);
      flare(g,166,559,17,A);flare(g,215,576,8,W);
    });
  }
  function book(g){
    pair(g,()=>{
      const binding='M112 779Q313 811 500 838V954Q298 847 116 832Z';
      fill(g,binding,B);
      fill(g,'M113 793Q348 782 500 843V936Q299 836 114 824Z',D);
      line(g,'M120 821C215 840 334 831 427 852 M167 837Q321 848 396 865',W,4.5);
      fill(g,'M231 850Q304 850 375 872L379 884Z',A);
      line(g,'M290 855Q410 893 500 938',A,4.5);
      flare(g,394,878,9,H);
    });
    fill(g,'M474 913H526L500 927Z',J);
    g.save();g.translate(500,883);g.font='bold 55px "Times New Roman",serif';
    g.fillStyle=A;g.textAlign='center';g.letterSpacing='6px';
    g.fillText('1902',3,16);g.restore();
    line(g,cover,D,21);line(g,cover,W,10);fill(g,cover,D);
    pair(g,()=>{
      fill(g,'M78 620C237 679 350 596 495 664C355 615 239 685 104 651L117 795L96 798Z',B);
      line(g,'M93 635Q179 663 334 646Q436 638 496 668',A,4);
      line(g,'M113 792L99 649Q162 674 279 663 M112 797Q184 817 298 816Q411 815 492 835',J,4);
      line(g,'M141 674Q194 685 254 678M150 803Q218 816 270 815',A,2.8);
      flare(g,205,682,10,W);
      fill(g,beast,A);
    });
    line(g,wordmark,H,1.3);fill(g,wordmark,H);
  }
  // At larger settings let the underline move down towards the book.
  // Keeping its baseline fixed would push the top spark over the English Y.
  const pen=StickerPrint.make(INK.map((i,id)=>({...i,maxHeight:id?324:340,baseline:652})),null,null,
    {span:689,area:376000,mid:456});
  const fits=pen.fits.map((fit,id)=>(scale=1)=>{
    const layout=fit(scale);
    // The top sweep on H ends on the balcony.
    if(id){
      layout.y=308-(scale-1)*234;
      layout.bottom=layout.y+layout.height;
      return layout;
    }
    const limit=605+242*Math.max(0,scale-1);
    layout.y-=Math.max(0,layout.bottom-limit);
    layout.bottom=Math.min(layout.bottom,limit);
    return layout;
  });
  function autograph(g,id,scale){
    const {x,y,k,angle}=fits[id](scale);
    const p=new Path2D();
    p.addPath(pen.shapes[id],new DOMMatrix().translate(x,y).rotate(angle*180/PI).scale(k));
    g.save();g.translate(0,8);line(g,p,D,34);fill(g,p,D);g.restore();
    line(g,p,D,38);line(g,p,W,31);line(g,p,D,26);fill(g,p,D);
    line(g,p,P,id?5.2:4.6);fill(g,p,P);
  }
  function plate(canvas,id,scale=1,overlay,offset){
    const g=canvas.getContext('2d'),u=canvas.width/1000;
    g.setTransform(u,0,0,u,0,0);g.clearRect(0,0,1000,1000);
    g.lineJoin=g.lineCap='round';
    for(const [w,c] of [[34,D],[22,H],[10,D]])line(g,die,c,w);
    fill(g,die,D);
    g.save();g.clip(die);
    frame(g);
    g.save();g.clip(glass);sky(g);g.restore();
    building(g,id);grounds(g);book(g);
    g.restore();
    StickerPrint.withOffset(g,offset,()=>autograph(g,id,scale));
  }
  const art={plate,shapes:pen.shapes,fits,...window.njuFinish};
  window.StickerArt=art;
  window.EDITIONS={nju:{name:'南京大学',operation:'Nanjing University',slogan:'紫金星阙 · 南京大学个人签名印花',
    first:ROSTER[0].name,roster:ROSTER,ink:INK,art}};
})();
