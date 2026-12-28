// 日月辉映. A flowering bank at Yan Lake, and the white tensile
// pavilion, willow fronds and a reflected crescent at Qing Lake.
window.jluLakes=({D,W,P,B,A,R,J,H,path,circle,fill,stroke,arc,mirror,star,rect,gradient,school,date,title,PI})=>{
  const die=circle(500,500,462),border=[[34,D],[24,W],[13,B],[8,D]];
  const letters=school(500,408,118,.977,.818),year=date(900,.68,.53),mark=title(757,381);
  const disk=circle(500,500,365);
  function bloom(g,x,y,s,a){
    g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);
    const petal=path('M0 4C-10 -1 -32 -39 -12 -47Q-2 -51 1 -45C14 -56 31 -38 18 -20Q12 -6 0 4Z');
    for(let i=0;i<5;i++){
      g.rotate(PI*.4);
      stroke(g,petal,D,6);fill(g,petal,W);
      fill(g,'M0 2Q-7 -9 -12 -32L-3 -22L2 -35L6 -16L14 -24L7 -5Z',R);
    }
    fill(g,circle(0,0,8),A);
    for(let i=0;i<10;i++){
      g.rotate(PI*.2);stroke(g,'M0 -6L2 -18',D,1.7);fill(g,circle(2,-18,2.7),A);
    }
    g.restore();
  }
  function leaf(g,x,y,rotation,s,c){
    g.save();g.translate(x,y);g.rotate(rotation);g.scale(s,s);
    const p='M0 0Q26 -24 62 -7Q30 17 0 0Z';
    stroke(g,p,D,5);fill(g,p,c);stroke(g,'M5 -1Q26 -4 45 -5',D,2.5);
    g.restore();
  }
  function branch(g){
    g.save();g.translate(500,500);g.scale(.88,.88);g.translate(-500,-500);
    fill(g,'M99 421Q164 349 234 270L338 198L303 245Q228 306 199 384Z',D);
    stroke(g,'M118 420Q241 203 397 231M268 253L284 161M316 232L349 195',D,11);
    stroke(g,'M175 328L241 264L334 224',A,3);
    leaf(g,311,230,-.92,1,J);leaf(g,327,226,.42,1.12,J);
    leaf(g,229,276,-1.56,1.08,B);leaf(g,194,322,.65,1.27,J);
    leaf(g,175,354,1.65,.87,J);leaf(g,240,321,.08,.71,B);
    bloom(g,354,220,.55,.46);bloom(g,212,308,.92,-.2);
    bloom(g,275,246,1.13,-.31);bloom(g,157,371,.505,.16);
    g.restore();
    bloom(g,165,676,.79,.28);bloom(g,200,715,.49,-.34);
    leaf(g,191,697,-.54,.74,J);
    fill(g,'M361 291Q340 267 328 283Q333 307 361 291Z M402 230Q412 212 435 226Q421 239 402 230Z',R);
    fill(g,'M222 629Q245 611 268 625Q245 642 222 629Z',W);
  }
  function willow(g){
    g.save();g.translate(994,0);g.scale(-1,1);
    stroke(g,'M141 389Q236 232 374 202',D,18);
    stroke(g,'M141 375Q208 275 327 222',J,5);
    for(let i=0;i<5;i++){
      const x=184+i*42,y=317-i*24,l=110-i*8;
      g.save();g.translate(x,y);
      stroke(g,'M0 0Q29 49 -6 '+l,D,6);stroke(g,'M0 0Q29 49 -6 '+l,A,2);
      for(let j=0;j<5;j++){
        const t=(j+1)/6,k=i%2===0?1:-1;
        g.save();g.translate((1-t)*t*58-t*t*6,98*(1-t)*t+t*t*l);g.rotate(.22-.55*(1-t));
        g.scale((j%2===0?-1:1)*k,.79);
        const p='M0 0C28 18 11 45 9 68Q15 33 0 0Z';
        stroke(g,p,D,4.5);fill(g,p,j%2===0?J:W);g.restore();
      }
      g.restore();
    }
    g.restore();
  }
  function horizon(g,night){
    if(night){
      fill(g,disk,gradient(g,137,421,D,B,J));
      let seed=42;
      for(let i=0;i<60;i++){
        seed=(seed*16807)%2147483647;
        const x=182+(seed%636),y=140+(seed%203);
        fill(g,circle(x,y,seed%3+1.1),W);
      }
      for(const [x,y,s] of [[521,208,16],[237,292,19],[330,228,12],[584,266,13],[559,194,7],[290,275,6]])star(g,x,y,s,W);
      stroke(g,'M555 187L626 141M598 307L717 222',B,3.6);
      // A cutout makes the stars and the graded night sky visible through the moon.
      const moon='M455 196A73 73 0 1 0 530 303A84 84 0 0 1 455 196Z';
      g.save();g.translate(33,-8);stroke(g,moon,D,5);fill(g,moon,H);g.restore();
    }else{
      fill(g,disk,gradient(g,165,372,J,W,A));
      for(let i=-10;i<=10;i++){
        g.save();g.translate(544,292);g.rotate(i*PI/20);
        fill(g,'M-3 -99L0 -202L4 -100Z',W);g.restore();
      }
      stroke(g,circle(544,292,93),R,3.3);
      fill(g,circle(544,292,81),A);
      fill(g,circle(544,292,71),R);
      for(const [x,y,s] of [[412,315,.85],[693,280,1.08],[670,332,.48]]){
        g.save();g.translate(x,y);g.scale(s,s);
        fill(g,'M-102 0L-65 -7Q-43 -28 -26 -17Q-2 -54 22 -16Q40 -27 52 -11L97 0Z',W);
        stroke(g,'M-52 10H16M32 10H48',W,3.5);g.restore();
      }
    }
    // Far shoreline, with low laboratory blocks at Yan Lake.
    if(!night)for(const [x,y,w] of [[381,341,112],[566,319,129],[691,294,118],[697,279,79]]){
      rect(g,x,y,w,92,D);rect(g,x,y+4,w,5,B);
      for(let row=0;row<4;row++)for(let j=5;j<w-7;j+=13)rect(g,x+j,y+14+row*17,8,8,row%2?B:W);
    }
    for(let i=0;i<72;i++){
      const x=136+i*10.5,h=10+Math.abs(Math.sin(i*45))*19+66*Math.pow(Math.abs((x-500)/390),2);
      rect(g,x-6,398-h,16,h+2,D);
      fill(g,circle(x,398-h,11),D);
      rect(g,x-3,399-h*.7,12,h*.7+2,B);
      fill(g,circle(x,399-h*.7,10),B);
    }
    if(night){
      const sail='M187 366Q242 360 278 297Q296 346 359 363Q255 342 187 366Z';
      stroke(g,sail,D,9);fill(g,sail,H);stroke(g,'M277 294V385M222 356V386M325 356V386',W,5);
      fill(g,'M278 304L300 353L261 354Z',J);
    }
    rect(g,99,393,810,292,gradient(g,391,692,night?J:B,B,D));
    rect(g,112,392,780,6,night?W:A);
    // Broken strips of light taper away from the sun and moon.
    for(let i=0;i<76;i++){
      const y=400+i*3.7,x=(night?438:548)+66*Math.sin(i*939),w=12+80*(1+Math.cos(17*i))*(1-i/94);
      rect(g,x-w/2,y,w,1.7+i/48,night?(i%7?B:W):(i%3?A:R));
    }
    for(let i=0;i<46;i++){
      const x=135+(i*119%715),y=408+(i*55%248);
      fill(g,'M'+x+' '+y+'l47 -2l17 2l-48 2Z',i%4?J:W);
    }
    fill(g,'M67 664Q309 568 510 644T910 588L821 978H139Z',D);
    stroke(g,'M100 664Q309 568 510 644T910 588',J,6);
    stroke(g,'M100 673Q309 577 510 653T910 597',B,3);
    if(night){
      for(let i=0;i<14;i++){
        const x=729+i*11,h=44+(i*79%128);
        stroke(g,'M'+x+' 659q8 -54 '+(i*17%50-25)+' -'+h,D,6);
        fill(g,'M'+x+' 657q18 -81 49 -'+h+'q-16 36 -49 '+h+'Z',D);
      }
      star(g,734,623,19,W);star(g,762,587,9,W);
    }
  }
  function draw(g,id){
    const night=id===1;
    fill(g,circle(500,500,457),B);fill(g,circle(500,500,451),D);
    stroke(g,circle(500,500,449),W,2.4);
    stroke(g,circle(500,500,369),B,8);stroke(g,circle(500,500,369),W,3);
    g.save();g.clip(disk);
    horizon(g,night);g.restore();
    fill(g,letters,W);
    mirror(g,()=>{
      star(g,127,336,20,A);
      stroke(g,arc(500,500,410,166,198),J,4.2);
      stroke(g,arc(500,500,397,166,197),B,2.4);
      for(let i=0;i<10;i++){
        const a=i*.063+.311;
        fill(g,circle(500-407*Math.cos(a),500+407*Math.sin(a),i===0?6.7:3.8),i%3?B:W);
      }
      star(g,262,834,17,A);
      stroke(g,arc(500,500,407,106,121),J,4.5);
    });
    if(night)willow(g);else branch(g);
    fill(g,mark,W);stroke(g,mark,W,2.5);fill(g,year,A);
    star(g,400,891,9,W);star(g,600,891,9,W);
  }
  return {die,border,draw,layout:{height:[366,380],base:681,mid:506,span:694}};
};
