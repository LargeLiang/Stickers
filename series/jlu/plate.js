// 清湖飞羽 • 1000-unit die. RGB separations encode polished trim,
// raised signature and blue enamel. The gaps between them are dark lacquer.
(() => {
  'use strict';
  const ink=window.INK, roster=window.ROSTER;
  const D='#000',S='#f00',P='#0f0',B='#00f';
  const path=d=>typeof d==='string'?new Path2D(d):d;
  const fill=(g,p,c)=>{g.fillStyle=c;g.fill(path(p),'evenodd')};
  const line=(g,p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke(path(p))};
  const circle=(x,y,r)=>{const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);return p};
  function mirror(g,fn){
    for(const dir of [1,-1]){
      g.save();if(dir<0){g.translate(1000,0);g.scale(-1,1)}
      fn();g.restore();
    }
  }
  // One continuous outer contour follows the wing tips and ribbon folds.
  const die=path(`M208 177 Q105 157 35 94 Q39 209 101 261 L34 222 Q36 312 94 370
     L39 349 Q46 447 97 492 L51 480 Q61 572 130 625 L78 681
     Q100 710 147 739 L107 779 Q156 789 178 805 L190 844
     Q270 854 360 897 L500 958 L640 897 Q730 854 810 844 L822 805
     Q844 789 893 779 L853 739 Q900 710 922 681 L870 625
     Q939 572 949 480 L903 492 Q954 447 961 349 L906 370
     Q964 312 966 222 L899 261 Q961 209 965 94 Q895 157 792 177
     A381 381 0 0 0 208 177Z`);
  const {emblem,swan,shield,typeset}=window.jluLettering;
  const school=typeset('JILIN UNIVERSITY',10,(x,w,width)=>
    new DOMMatrix().translate(500,422).rotate(95*x/width-(x>width*.46?1.35:0)).translate(0,-337).scale(.69,.748).translate(-w/2,-33));
  const date=typeset('1946',11,(x,w)=>new DOMMatrix().translate(500,880).scale(.635,.48).translate(x-w/2,-33));
  const title=new Path2D(),name=window.jluWordmark;
  title.addPath(path(name.d),new DOMMatrix().translate(500,767).scale(432/name.w,123/name.h).translate(-name.w/2,-name.h/2));
  function star(g,x,y,s,c){
    g.save();g.translate(x,y);g.scale(s,s);
    fill(g,'M0 -1Q.09 -.14 .79 0Q.09 .14 0 1Q-.09 .14 -.79 0Q-.09 -.14 0 -1Z',c);
    g.restore();
  }
  function medallion(g){
    fill(g,circle(500,422,377),B);
    fill(g,circle(500,422,371),D);
    line(g,circle(500,422,369),S,3);
    fill(g,circle(500,422,306),B);
    line(g,circle(500,422,306),S,4);
    line(g,circle(500,422,298),D,6);
    fill(g,circle(500,422,289),'#000076');
    line(g,circle(500,422,289),'#880040',2);
    g.save();g.translate(500,422);
    for(let i=0;i<84;i++){
      const a=i*Math.PI/42;
      g.save();g.rotate(a);
      fill(g,'M-7 -286H4L0 -51Z',i%2?'#0000a6':'#00008c');
      if(i%2===0)fill(g,'M-2 -297L0 -268L2 -297Z',S);
      g.restore();
    }
    g.restore();
    fill(g,school,S);
    mirror(g,()=>{
      star(g,234,215,12,S);
      star(g,306,250,30,S);
      star(g,334,210,11,S);
      star(g,279,280,9,S);
      fill(g,circle(355,215,4),S);
    });
    // JLU swan lifted clear of the tip of each pen.
    g.save();g.translate(500,246);g.scale(.906,.906);g.translate(-331,-345);
    line(g,shield,D,8);fill(g,shield,'#a5005a');
    line(g,swan,D,12);fill(g,swan,S);
    g.restore();
  }
  function feathers(g){
    const quills=[
      ['M35 94C122 179 202 132 282 318L336 413C163 348 40 260 35 94Z',
       'M49 129Q80 249 295 367Q101 279 49 129Z',
       'M35 94Q110 179 226 262Q189 250 144 225Q202 305 335 406Q62 252 35 94Z'],
      ['M34 222C124 299 202 263 341 480Q46 416 34 222Z',
       'M47 253Q107 383 311 459Q109 407 47 253Z',
       'M34 222Q91 300 193 355L154 348Q200 398 341 479Q68 361 34 222Z'],
      ['M39 349C164 414 265 385 365 564Q58 524 39 349Z',
       'M56 373Q99 459 319 543Q120 496 56 373Z',
       'M39 349Q110 435 216 450L169 456L362 562Q102 468 39 349Z'],
      ['M51 480Q137 507 222 517Q303 523 391 650Q86 639 51 480Z',
       'M66 499Q160 591 349 632Q142 603 66 499Z',
       'M51 480Q95 527 218 555L169 557L391 650Q115 579 51 480Z']
    ];
    for(const [p,groove,shade] of quills){
      line(g,p,D,16);fill(g,p,S);
      fill(g,shade,'#2900d6');fill(g,groove,D);
      line(g,p,D,6);
    }
  }
  function lake(g){
    const field=path('M87 588C190 604 227 436 387 390Q500 357 613 390C773 436 810 604 913 588L817 696L500 781L183 696Z');
    const fade=g.createLinearGradient(0,350,0,705);
    fade.addColorStop(0,'#00006800');fade.addColorStop(.26,'#000063');fade.addColorStop(.8,'#0000ac');fade.addColorStop(1,D);
    fill(g,field,fade);
    g.save();g.clip(field);
    for(let i=0;i<18;i++){
      const y=478+i*14;
      line(g,'M60 '+(y-18)+' Q185 '+(y+82)+' 400 '+y+' T940 '+(y-12),i%4?'#3700a0':'#85007a',i%4?2:3.5);
      line(g,'M940 '+(y-30)+' Q820 '+(y+69)+' 690 '+(y+2)+' T48 '+(y+10),'#2700a3',1.6);
    }
    g.restore();
    mirror(g,()=>{
      fill(g,'M97 582C228 553 215 429 395 390C249 443 253 569 97 582Z',B);
      fill(g,'M145 574C246 533 256 440 362 405C277 449 254 551 145 574Z',S);
      const crest='M87 590C144 663 231 542 135 549Q146 527 176 530C247 534 243 616 312 642Q266 623 248 613Q288 660 405 693Q177 726 87 590Z';
      fill(g,crest,D);line(g,crest,S,5);
      fill(g,'M128 622C210 625 213 553 160 542Q194 534 219 584Q247 641 284 656Q226 648 208 623Q185 639 128 622Z',B);
      fill(g,'M150 544C200 536 202 593 157 595Q193 575 150 544Z',S);
      fill(g,'M121 604C153 600 154 565 112 567Q149 559 155 580Q158 603 121 604Z',S);
      fill(g,circle(127,583,6),S);
      fill(g,'M205 599Q212 630 251 642Q222 626 205 599Z',S);
      fill(g,'M236 622Q287 659 367 686Q273 670 236 622Z',S);
    });
  }
  function ribbon(g){
    mirror(g,()=>{
      const p='M78 681L133 619Q219 670 311 679L264 833Q188 793 107 779L147 739Z';
      line(g,p,D,9);fill(g,p,B);line(g,p,S,4);
      fill(g,'M83 681L208 699L146 738Z M120 774L206 728L206 774Z',D);
      line(g,'M103 678L137 639L236 676 M139 774L244 813',S,3);
    });
    fill(g,'M196 820L500 786L804 820L723 864L500 951L277 864Z',B);
    fill(g,'M233 832L500 817L767 832L500 940Z',D);
    line(g,'M334 871L500 940L666 871',S,4);
    fill(g,'M465 907H535L500 926Z',S);
    fill(g,date,S);
    mirror(g,()=>{
      fill(g,'M355 863L419 875L411 884Z',S);
      fill(g,'M342 851L408 866L383 865Z',B);
    });
    const band=path('M190 653Q500 707 810 653L835 755L810 844Q500 861 190 844L165 755Z');
    line(g,band,D,18);line(g,band,S,10);line(g,band,B,4);fill(g,band,D);
    line(g,'M199 665Q500 718 801 665 M201 833Q500 849 799 833','#4d00ac',3);
    mirror(g,()=>{
      // Faceted six-point snow crystals at the folds.
      g.save();g.translate(220,755);
      for(let i=0;i<6;i++){
        g.rotate(Math.PI/3);
        fill(g,'M0 -40L3 -33V-8L0 0L-3 -8V-33Z',S);
        line(g,'M-10 -28L0 -18L10 -28',S,4);
        fill(g,'M0 -65L4 -52L0 -46L-4 -52Z',B);
      }
      g.restore();
    });
    line(g,title,S,1.15);fill(g,title,S);
  }
  const pen=StickerPrint.make(ink.map((a,i)=>({...a,angle:i?-.053:-.021,
    maxHeight:i?345:342,baseline:653})),null,null,{span:666,area:280000,mid:489});
  function autograph(g,id,scale){
    const {x,y,k,angle}=pen.fits[id](scale);
    const p=new Path2D();
    p.addPath(pen.shapes[id],new DOMMatrix().translate(x,y).rotate(angle*180/Math.PI).scale(k));
    const spread=id?6.1:5.6;
    g.save();g.translate(0,8);line(g,p,D,spread+29);fill(g,p,D);g.restore();
    line(g,p,'#950067',spread+29);
    line(g,p,D,spread+24);fill(g,p,D);
    line(g,p,P,spread);fill(g,p,P);
  }
  function plate(canvas,id,scale=1,overlay,offset){
    const g=canvas.getContext('2d'),unit=canvas.width/1000;
    g.setTransform(unit,0,0,unit,0,0);g.clearRect(0,0,1000,1000);
    g.lineJoin=g.lineCap='round';
    line(g,die,D,32);line(g,die,S,21);line(g,die,D,10);
    g.fillStyle=D;g.fill(die);
    g.save();g.clip(die);
    medallion(g);mirror(g,()=>feathers(g));
    lake(g);ribbon(g);
    g.restore();
    StickerPrint.withOffset(g,offset,()=>autograph(g,id,scale));
  }
  const art={plate,emblem,shapes:pen.shapes,fits:pen.fits,...window.jluFinish};
  window.StickerArt=art;
  window.EDITIONS={jlu:{name:'吉林大学',operation:'Jilin University',slogan:'清湖飞羽 · 吉林大学个人签名印花',
    first:roster[0].name,roster,ink,art}};
})();
