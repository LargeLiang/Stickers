// Team emblems live in their own coordinate system. The curve follows the
// falcon in the supplied signature reference. Its cutaways reveal the glass.
(() => {
  const falcon = new Path2D(`
    M1153 435
    C1034 566 1061 655 1151 685
    C1055 602 1091 502 1237 434
    C1135 546 1145 590 1238 646
    Q1214 615 1200 591
    C1252 476 1318 430 1428 470
    C1488 470 1509 488 1501 533
    C1437 499 1373 550 1418 603
    C1451 641 1568 642 1582 745
    C1536 690 1450 684 1343 675
    C1468 702 1575 787 1503 916
    C1518 835 1483 796 1439 765
    C1512 875 1480 953 1284 1031
    C1178 995 1115 964 1064 891
    C1129 932 1198 918 1283 977
    C1224 853 1021 972 1014 694
    C1059 807 1140 826 1215 814
    C942 769 938 529 1153 435 Z
  `);
  const symbol=new Path2D();
  symbol.addPath(falcon,new DOMMatrix().scale(.605).translate(-1291,-431));
  window.CLUBS={
    falcons:{name:'Team Falcons',zh:'猎鹰',emblem:symbol,accent:'#51f1b3',
      // linear combinations of these three emerald inks tint the glass.
      tints:[[.005,.235,.161],[.011,.702,.461],[.72,1.,.926]]}
  };
  if(!window.FAZE_INK)return;
  // Rounded shoulders on the new FaZe emblem. The silhouette and cuts use
  // the same 1000 x 660 coordinates, even on the smaller autograph version.
  const shape=new Path2D(FAZE_INK.d),icon=new Path2D();
  icon.addPath(shape,new DOMMatrix().translate(-195,60).scale(.39));
  const cuts=new Path2D(`
    M44 -6 L150 73 266 30 338 127 M150 73 L133 128 M266 30 L246 -5
    M394 -8 L366 53 442 92 531 41 606 114 710 58 794 128
    M366 53 L338 127 M442 92 L397 175 M531 41 L578 -4 M710 58 L674 -8
    M710 58 L841 36 908 86 966 34 M841 36 L858 -6 M908 86 L847 135
    M116 192 L242 230 315 167 M242 230 L276 327 M242 230 L352 261 414 175
    M352 261 L350 322 M352 261 L455 292 539 248 584 281
    M399 150 L490 193 566 154 606 114 M490 193 L455 292 510 368 445 429 399 402
    M566 154 L599 212 M539 248 L490 193 M539 248 L572 349 631 307
    M572 349 L510 368 M572 349 L635 430 733 368 796 427 877 318
    M733 368 L703 307 M796 427 L812 482 M635 430 L681 480
    M445 429 L529 464 635 430 M529 464 L510 368 M529 464 L498 543 419 499
    M498 543 L581 530 562 457 M498 543 L409 619
  `);
  // A few thinner pieces show a little of the backlit glass through the
  // enamel. Each follows the actual leadwork, including the long top bar.
  const facets=new Path2D(`
    M44 -6 L150 73 266 30 246 -5 Z M150 73 L133 128 338 127 266 30 Z
    M394 -8 L366 53 442 92 531 41 578 -4 Z M442 92 L397 175 490 193 566 154 606 114 531 41 Z
    M710 58 L794 128 847 135 908 86 841 36 Z M841 36 L858 -6 1003 -6 966 34 908 86 Z
    M242 230 L276 327 350 322 352 261 Z M490 193 L455 292 539 248 Z
    M445 429 L510 368 455 292 352 261 350 322 400 341 399 402 Z
    M572 349 L635 430 733 368 703 307 631 307 Z
    M733 368 L796 427 877 318 928 315 811 483 681 480 635 430 Z
    M445 429 L529 464 498 543 419 499 399 402 Z
    M498 543 L409 619 409 671 581 530 Z
  `);
  function badge(size,y){
    const place=new DOMMatrix().translate(-size/2,y).scale(size/1000);
    const placePath=p=>{const copy=new Path2D();copy.addPath(p,place);return copy};
    return {mark:placePath(shape),joints:placePath(cuts),facets:placePath(facets)};
  }
  const faze={faze:true,name:'FaZe Clan',shortName:'FaZe',zh:'同人版',emblem:icon,accent:'#ff5364',
    tints:[[.385,.005,.052],[.95,.031,.123],[1.,.736,.751]]};
  CLUBS.faze={...faze,...badge(618,-236)};
  CLUBS['faze-team']={...faze,...badge(640,-198),teamOnly:true};
})();
