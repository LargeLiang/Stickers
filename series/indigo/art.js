// One print plate, three material channels. Red = foil, green = signature, blue = enamel.
// Geometry in a 1000 unit square. Transparent pixels are outside the die.
(() => {
  const INK=window.INK,roster=window.ROSTER;
  const tau = Math.PI * 2;
  const foil = '#f00', carbon = '#000006';
  const die = 'M469 56Q500 30 531 56L688 193L750 137L815 146L805 206L857 262H898V335L963 397Q987 421 965 448L739 693L500 823L261 693L35 448Q13 421 37 397L102 335V262H143L195 206L185 146L250 137L312 193Z';
  // This half of the mark is drawn in poster coordinates, around the vertical centre.
  const left = [
    'M1905 431H1916V524H1905Z M1880 524H1905V554H1880Z',
    'M1893 478V507Q1886 510 1880 518L1860 499Q1874 484 1893 478Z',
    'M1777 443H1804C1804 473 1830 499 1861 499V554H1833V522C1800 511 1777 480 1777 443Z',
    'M1768 485H1789V506H1768Z M1714 528H1742V506H1767Q1783 553 1837 554L1863 601Q1847 597 1828 609L1796 554H1714Z',
    'M1773 554H1786L1821 615Q1801 636 1811 665L1786 679Q1775 655 1784 622H1813Z',
    'M1770 597H1798L1784 622Z M1728 712L1786 679L1794 692L1736 725Z',
    'M1794 692L1819 678Q1837 696 1866 691L1920 786V809L1858 701L1847 720Q1813 717 1794 692Z',
    'M1758 745H1782L1770 766Z M1782 728H1813L1798 755Z',
    'M1862 601H1876V619H1885Q1888 628 1896 634H1887Q1878 628 1876 619H1868V631L1858 637Q1855 625 1869 612Z',
    'M1876 601Q1880 581 1905 568V554H1920V565Q1894 565 1885 601Z',
    'M1867 651L1875 646H1896L1920 666H1898L1893 654Q1879 657 1867 651Z',
    'M1873 689Q1891 682 1898 666L1920 704V771Z'
  ].join(' ');
  const core = 'M1905 568Q1920 562 1935 568L1935 584Q1946 590 1948 601H1956V619H1948Q1943 632 1935 634H1944V646L1920 666L1896 646V634H1905Q1897 632 1892 619H1884V601H1892Q1895 590 1905 584Z M1911 637H1929L1920 643Z M1896 634L1920 655L1944 634V646L1920 666L1896 646Z';
  const emblem = new Path2D();
  const translate = (x,y,s,t=s) => new DOMMatrix([s,0,0,t,x,y]);
  for (let s of [1,-1]) emblem.addPath(new Path2D(left), translate(-1920*s,-431,s,1));
  emblem.addPath(new Path2D(core), translate(-1920,-431,1));
  const operation='Indigo';
  const print=StickerPrint.make(INK,operation,'02');
  function plate(c,id,scale=1,overlay,offset) {
    const ctx = c.getContext('2d');
    const k = c.width/1000;
    ctx.setTransform(k,0,0,k,0,0);
    ctx.clearRect(0,0,1000,1000);
    ctx.lineJoin='round';
    function draw(d,color,sw=0,stroke=carbon,rule='nonzero'){
      const p=typeof d==='string' ? new Path2D(d) : d;
      if(sw){ctx.strokeStyle=stroke;ctx.lineWidth=sw;ctx.stroke(p)}
      if(color){ctx.fillStyle=color;ctx.fill(p,rule)}
    }
    function group(x,y,sx,sy,fn){
      ctx.save(); ctx.translate(x,y); ctx.scale(sx,sy);fn();ctx.restore();
    }
    const ring=(x,y,r,w,color)=>{
      ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
    };
    const chip = (x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
    const dot = (x,y,r,color)=>{
      ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=color;ctx.fill();
    };
    StickerPrint.dieEdge(ctx,die);
    ctx.save();ctx.clip(new Path2D(die));
    draw('M500 53L960 426L500 925L40 426Z','#250020',6,foil);
    for(let i=0;i<18;i++) ring(500,409,154+i*15,i%4===0?3:1.6,'#7a000c');
    for(let s of [-1,1]){
      group(500,0,s,1,()=>{
        draw('M20 109L419 437L26 872L14 860L400 437L16 119Z',foil);
        for(let j=0;j<20;j++){
          let x=40+j*18,y=117+j*14.8;
          draw('M'+x+' '+y+'l13 11 -22 12 -10 -9Z',j%4===1?foil:'#800013');
        }
        // Small nested wave crests climbing the flanks.
        for(let j=0;j<7;j++)for(let i=-1;i<4;i++){
          let x=130+i*140+(j%2)*70,y=347+j*54;
          ctx.beginPath();ctx.arc(x,y,70,Math.PI,2*Math.PI);
          ctx.fillStyle='#15001c';ctx.fill();
          for(let m=0;m<5;m++){
            ctx.beginPath();ctx.arc(x,y,68-m*12,Math.PI,2*Math.PI);
            ctx.lineWidth=m===0?5:2.5;ctx.strokeStyle=m===0?foil:'#99000e';ctx.stroke();
          }
          dot(x,y,7,foil);
        }
        // Drawn wave with a forked tip, foam and parallel engraved lines.
        group(27,5,1,1,()=>{
          draw('M27 532C128 413 220 520 284 403C308 362 376 360 398 407Q370 390 351 405Q393 416 374 449Q369 428 344 434Q360 450 343 461C339 427 292 493 331 547C393 621 431 572 469 568L466 793H31Z',carbon,9,foil);
          draw('M65 548C140 460 245 512 287 423Q299 403 324 398Q280 427 289 492C239 496 163 591 65 548Z',foil);
          for(let j=0;j<14;j++){
            let y=568+j*13;
            draw('M60 '+y+' C170 '+(y-44)+' '+(222-j*3)+' '+(576+j*12)+' '+(275-j*2)+' '+(477+j*16)+' C'+(301-j*3)+' '+(576+j*10)+' 347 '+(640+j*12)+' 452 '+(586+j*11),null,j%4===0?6:2.6,j%3===0?foil:'#920005');
          }
          draw('M119 612C143 549 213 583 223 517Q268 561 228 613C231 572 202 609 189 579Q184 611 156 595L153 621Z',foil);
          for(const [x,y,r] of [[257,409,6],[271,389,9],[316,360,5],[227,440,3],[293,370,3],[365,467,6],[357,488,3],[155,539,8],[235,526,5],[183,542,4],[120,541,3]])dot(x,y,r,foil);
        });
      });
    }
    // The centre stays dark, separating the crest from the wave engraving.
    draw('M500 81L810 382L500 754L190 382Z',carbon,12,carbon);
    draw('M500 89L792 382L500 735L208 382Z','#00002a',4,foil);
    for(let r of [205,215,225,251])ring(500,400,r,3,r===225?foil:'#49002f');
    for(let i=0;i<96;i++){
      group(500,400,1,1,()=>{
        ctx.rotate(tau*i/96);
        chip(-1.6,226,3.2,i%6?7:22,i%6?'#850003':foil);
      });
    }
    for(let i=0;i<14;i++) for(let j=0;j<27;j++){
      let x=500+(j-13)*13+(i%2)*6.5;
      if(Math.abs(x-500)<i*13+10)dot(x,146+i*13,1.3+i*.14,'#000076');
    }
    ctx.restore();
    // Enamel inlay traced from the supplied INDIGO mark.
    StickerPrint.crest(ctx,emblem,98,1.71);
    print.finish(ctx,id,scale,offset);
  }
  window.StickerArt={plate,emblem,shapes:print.shapes,fits:print.fits,red:false};
  window.EDITIONS={};
  window.EDITIONS['indigo']={name:'浸蓝测试作战',operation,
    slogan:'潮起云涌',art:window.StickerArt,ink:INK,roster,first:'陈千语'};
})();

