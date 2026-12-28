// Artwork masks. Foil (R), handwritten ink (G) and the operation insignia (B)
// receive different lighting from the material shader.
(() => {
  const INK=window.INK,roster=window.ROSTER;
  const black='#000006',foil='#ff0000';

  const emblem=new Path2D();
  emblem.addPath(new Path2D(RE_IGNITION_MARK),new DOMMatrix().scale(.615).translate(-566.5,-1528.7));
  // The cut follows the fire tips above and the descending chevrons below.
  const die=new Path2D(
    'M28 238L69 198L140 229L117 124Q234 153 316 220L307 133L366 152Q376 101 504 33Q483 103 534 130L592 68L670 162L659 220Q746 152 900 110L866 245L943 211L971 257L885 386L940 362L912 483L970 600L843 693L500 823L143 693L30 612L90 478L55 362L111 393Z');
  const operation='Re-Ignition';
  const print=StickerPrint.make(INK,operation,'01');
  function plate(c,id,scale=1,overlay,offset) {
    const ctx=c.getContext('2d'),dpi=c.width/1000;
    ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,1000,1000);
    ctx.lineJoin='round';ctx.lineCap='round';
    const draw=(d,fill,weight=0,outline=black,rule='nonzero')=>{
      const path=typeof d==='string'?new Path2D(d):d;
      if(weight){ctx.strokeStyle=outline;ctx.lineWidth=weight;ctx.stroke(path)}
      if(fill){ctx.fillStyle=fill;ctx.fill(path,rule)}
    };
    function group(x,y,s,t,fn){
      ctx.save();ctx.translate(x,y);ctx.scale(s,t);fn();ctx.restore();
    }
    function dot(x,y,r,color){
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    }
    function flare(x,y,sz){
      group(x,y,sz,sz,()=>draw('M0 -19Q1 -1 12 0Q1 1 0 19Q-1 1 -12 0Q-1 -1 0 -19Z',foil));
    }
    StickerPrint.dieEdge(ctx,die);
    ctx.save();ctx.clip(die);
    // A spot screen fades towards the centre of the emblem.
    draw('M74 200L109 83L450 245L500 47L590 172L941 80L947 392L820 733H201L55 397Z','#260011');
    for(let j=0;j<38;j++){
      for(let i=0;i<58;i++){
        const x=37+16*i+(j%2)*8,y=120+j*16;
        const r=1+5.1*Math.abs(x-500)/500;
        dot(x,y,r,'#810004');
      }
    }
    // The three rising slashes on the operation poster continue through the crest.
    draw('M338 223C376 123 387 127 494 51C461 124 542 141 515 190C567 146 541 116 594 89C572 168 675 173 661 253L541 331Z',foil,13,black);
    draw('M395 188Q419 128 466 107Q436 133 474 175L483 230Z M546 200Q595 153 584 128C587 171 665 221 605 261Z',black);
    draw('M108 265L500 147L894 265L746 673L500 917L252 673Z',black,5,foil);
    for(const side of [-1,1]){
      group(500,0,side,1,()=>{
        // Engraved housing and speed stripes.
        draw('M0 152L236 224L321 296L0 786Z','#170012',3,'#890014');
        draw('M0 168L189 229H0Z','#66000e');
        for(let j=0;j<7;j++){
          const x=49+j*20;
          draw('M'+x+' 239l13 0 -60 105 -13 0Z','#340006');
        }
        for(let j=0;j<10;j++){
          const x=295+j*21;
          draw('M'+x+' 396l11 -6 45 109 -19 0Z','#660010');
        }
        // Each side is a cut flame with two curling ribbons of foil.
        draw('M291 669C301 539 505 535 463 576Q478 521 393 465Q397 507 369 501C357 454 453 474 419 390C393 431 352 412 383 364L461 249L368 273C348 244 367 177 381 131C290 181 284 207 272 250C263 211 239 196 197 194C239 239 221 272 243 308C207 302 192 279 180 262C176 375 309 416 278 493Q243 456 194 452C242 490 177 599 291 669Z',foil,8,black);
        draw('M305 620Q304 553 390 515C373 540 392 542 408 541Q357 568 305 620Z M321 457Q328 421 351 400Q321 411 287 378C317 410 290 429 321 457Z M246 257Q303 291 318 217L354 165C308 260 359 274 314 354Q318 306 246 257Z',black);
        draw('M414 311C355 381 373 439 330 486C369 418 340 397 414 311Z M291 590C317 539 370 530 345 468Q389 510 328 551Z M415 417Q416 457 392 475Z',black);
        draw('M366 348L370 368L353 380Z M384 533L404 511L385 522Z M399 293L392 309L410 297Z',black);
        for(let i=0;i<5;i++)dot(310+i*6,519-i*10,4-i*.52,black);
        draw('M280 683C310 596 395 593 460 591L425 623L337 663L395 625Q345 638 280 683Z',foil);
        draw('M212 645Q142 606 153 562Q168 577 178 571Q135 509 192 475Q176 507 208 516L245 603Z',foil);
        draw('M149 636L88 588L45 591Z M340 229L360 199L357 232Z M294 178L302 147L330 141Z',foil);
        for(let j=0;j<7;j++){
          const x=310+j*19;
          draw('M'+x+' 682l29 -17 7 0 -29 17Z',foil);
        }
        for(const [x,y,z] of [[95,226,.6],[390,446,.95],[355,540,.47],[299,326,.47],[406,579,1.12],[156,625,.53],[65,596,1.3]])flare(x,y,z);
        for(let j=0;j<23;j++){
          const x=119+(j*79)%298,y=274+(j*68)%366;
          draw('M'+x+' '+y+'l'+(6+j%4)+' -14 -1 10Z',j%3?'#ad0002':foil);
        }
      });
    }
    // Recess behind the operation mark.
    draw('M213 247H787L500 744Z',black,10,'#6c0007');
    draw('M247 266H753L500 709Z','#35000b',4,foil);
    for(let i=0;i<12;i++)draw('M'+(256+i*9)+' '+(278+i*5)+'H'+(744-i*9)+'L500 '+(697-i*10)+'Z',null,1.8,'#78000e');
    ctx.restore();
    StickerPrint.crest(ctx,emblem,116,2.04);
    print.finish(ctx,id,scale,offset);
  }
  window.StickerArt={plate,emblem,shapes:print.shapes,fits:print.fits,red:true};
  window.EDITIONS['re-ignition']={name:'重燃测试作战',operation,
    slogan:'所谓极限，只存在于突破之前',art:window.StickerArt,ink:INK,roster,first:'余烬'};
})();

