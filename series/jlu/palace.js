// 朝阳校区地质宫. The taller central hall and its lower portico are
// drawn from the front elevation, using the same roof pitch on both blocks.
window.jluPalace=({D,W,P,B,A,R,J,H,path,circle,fill,stroke,arc,mirror,star,rect,gradient,school,date,title,PI})=>{
  const die=path('M55 486A445 445 0 0 1 945 486V783Q945 806 927 822L838 902Q817 920 787 920H654L591 953H409L346 920H213Q183 920 162 902L73 822Q55 806 55 783Z');
  const border=[[34,D],[23,W],[10,D]];
  const letters=school(486,397,115,.89,.571), year=date(900,.705,.54),mark=title(774,413);
  const windowFrame=path('M132 486A368 368 0 0 1 868 486V627H132Z');
  const stamp=path('M78 486A422 422 0 0 1 922 486V778Q922 798 905 812L826 881Q809 897 784 897H650L587 930H413L350 897H216Q191 897 174 881L95 812Q78 798 78 778Z');
  function sky(g){
    fill(g,windowFrame,gradient(g,122,384,B,J,W));
    fill(g,circle(500,253,104),A);
    stroke(g,circle(500,253,114),W,2.6);
    for(let i=-13;i<=13;i++){
      const a=i*PI/25;
      g.save();g.translate(500,253);g.rotate(a);
      fill(g,i%2?'M-2 -125L0 -159L2 -125Z':'M-2 -125L0 -206L2 -125Z',W);
      g.restore();
    }
    mirror(g,()=>{
      fill(g,'M115 293H227Q235 279 254 284C272 244 320 264 318 280Q361 265 391 293Z',W);
      fill(g,'M132 318H292L267 311H202L187 307H121Z',W);
      stroke(g,'M210 301H336M316 309H351',W,3.8);
      star(g,331,236,14,W);
      fill(g,circle(304,247,3.2),W);
    });
  }
  function roof(g,x,y,width,h,div){
    g.save();g.translate(x,y);g.scale(width/400,h/100);
    const ridge=path('M-136 6 Q-163 66 -214 76 Q-177 87 -119 87H119Q177 87 214 76Q163 66 136 6Z');
    stroke(g,ridge,D,19);fill(g,ridge,J);
    fill(g,'M-212 76Q-126 70 0 69T212 76Q179 90 79 87H-78Q-182 86 -212 76Z',D);
    for(let i=-div;i<=div;i++){
      const k=i/div;
      stroke(g,'M'+132*k+' 11L'+167*k+' 72',D,4.8);
      stroke(g,'M'+(132*k+2)+' 11L'+(167*k+2)+' 72',B,2.3);
    }
    for(const side of [-1,1]){
      g.save();g.scale(side,1);
      fill(g,'M135 8L152 41L196 76H169Z',D);
      stroke(g,'M134 10Q156 60 209 76',J,5);
      stroke(g,'M135 10L174 75',W,3);
      fill(g,'M129 10L137 -5L150 -6L147 4L140 7L144 16L138 18Z',D);
      stroke(g,'M135 7L140 -1L146 -2',A,4);
      g.restore();
    }
    stroke(g,'M-133 4H133',D,11);
    stroke(g,'M-133 1H133',W,4.6);
    stroke(g,'M-211 75Q-177 82 -110 82H110Q177 82 211 75',A,5);
    rect(g,-180,89,360,10,D);
    for(let i=-8;i<=8;i++)rect(g,i*21-6,90,12,6,A);
    g.restore();
  }
  function facade(g){
    // Set-back side halls sit behind the full-height central projection.
    rect(g,58,370,884,242,W);
    mirror(g,()=>{
      rect(g,60,371,326,20,D);
      for(let i=0;i<10;i++){
        const x=74+i*29;
        rect(g,x,389,19,31,D);rect(g,x+4,394,4,21,B);
      }
      rect(g,67,423,291,18,D);rect(g,65,425,291,6,A);
      for(let i=0;i<7;i++){
        const x=74+i*42;
        rect(g,x,441,31,120,D);
        rect(g,x+8,452,15,81,B);
        rect(g,x+31,441,11,122,R);
        rect(g,x+31,441,3,122,A);
        rect(g,x+2,480,29,9,W);
      }
      rect(g,62,563,285,7,D);
      roof(g,207,306,296,76,9);
    });
    rect(g,300,285,400,294,D);
    rect(g,309,292,382,282,W);
    mirror(g,()=>{
      for(let row=0;row<4;row++)for(let col=0;col<2;col++){
        const x=323+col*33,y=309+row*56;
        rect(g,x,y,22,35,D);
        rect(g,x+3,y+5,6,23,B);rect(g,x+13,y+5,5,23,B);
        rect(g,x-3,y+35,28,5,A);
      }
    });
    rect(g,389,297,222,268,D);
    for(let i=0;i<6;i++){
      const x=396+i*35;
      rect(g,x,301,31,50,R);rect(g,x+4,301,22,50,D);
      rect(g,x+8,309,9,37,J);rect(g,x+19,309,4,37,B);
      rect(g,x+4,357,23,48,B);
    }
    rect(g,384,350,232,9,W);
    roof(g,500,200,424,104,14);
    for(let i=0;i<6;i++){
      const x=384+43*i;
      rect(g,x,408,17,133,R);rect(g,x+1,410,4,132,A);
      rect(g,x-4,410,25,12,D);rect(g,x-4,417,25,5,A);
      rect(g,x-3,537,23,12,W);
    }
    roof(g,500,369,251,47,10);
    for(let i=0;i<4;i++)rect(g,360-i*7,552+i*8,280+i*14,4,J);
    rect(g,74,467,852,184,gradient(g,467,632,'#00000000','#000000a6',D));
  }
  function frames(g){
    fill(g,stamp,D);stroke(g,stamp,A,4);
    stroke(g,arc(500,486,432,180,360),J,4);
    fill(g,letters,W);
    stroke(g,arc(500,486,371,179,361),A,3);
    mirror(g,()=>{
      star(g,153,293,10,A);
    });
    g.save();g.clip(windowFrame);sky(g);g.restore();
    g.save();g.clip(stamp);facade(g);g.restore();
    // Thin stepped bands echo the stone balustrades and wooden lattice.
    mirror(g,()=>{
      fill(g,'M82 568H118V763L195 839V875L85 782Z',B);
      stroke(g,'M98 578V686H215V652H180V674M122 570V628H244',J,5);
      stroke(g,'M91 570V695H226V642H170V673H192V662 M230 695H381',A,3);
      stroke(g,'M157 773H200V735H166V763H183V748 M189 735V707H122V765L215 855H350L376 881H406',W,6);
      stroke(g,'M137 722V760L221 840H359L381 862H413',J,6);
      fill(g,'M172 793L213 807L206 766L226 792L225 824L194 818Z',A);
      stroke(g,'M89 793L181 876H274',A,4);
      fill(g,'M233 871H324L345 890H252Z',J);
      fill(g,'M233 702H354L368 710H248Z',B);
    });
    fill(g,mark,W);stroke(g,mark,W,2.1);
    fill(g,year,A);
    fill(g,'M409 855H591L575 862H425Z',J);
    mirror(g,()=>star(g,395,899,10,W));
  }
  return {die,border,draw:frames,layout:{height:[366,372],base:685,mid:514,span:690}};
};
