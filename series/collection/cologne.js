// Cologne print separations on a 1000-unit board. The base is the circular die.
// Its RGB channels hold glass, rosettes and enamel, with the rest left as lead.
// The transparent overprint holds lettering, pen and pen surround in RGB and
// uses opaque black for the falcon's raised edge and the joints in its glass.
(() => {
  'use strict';
  const ink=window.INK,roster=window.ROSTER;
  const type=StickerPrint.make(ink.map(a=>({...a,maxHeight:506,baseline:746})),
    null,null,{span:767,area:324000,mid:472});
  const lead='#000',glass='#f00',flower='#0f0',enamel='#00f';
  const path=d=>typeof d==='string'?new Path2D(d):d;
  const arc=(x,y,r)=>{const p=new Path2D();p.arc(x,y,r,0,2*Math.PI);return p};
  const fill=(g,p,c)=>{g.fillStyle=c;g.fill(path(p),'evenodd')};
  const line=(g,p,c,w)=>{g.lineWidth=w;g.strokeStyle=c;g.stroke(path(p))};
  const step=Math.PI/6;
  function rosette(g){
    g.save();g.translate(0,-407);
    fill(g,arc(0,0,53),glass);
    line(g,arc(0,0,53),lead,3.8);
    // Five round lobes, a thin bright joint around each and a double boss.
    for(let i=0;i<5;i++){
      const p='M-10 -14 C-22 -23 -16 -44 0 -44 C16 -44 22 -23 10 -14Z';
      fill(g,p,flower);
      line(g,p,'#fa0500',2.1);
      g.rotate(2*Math.PI/5);
    }
    fill(g,arc(0,0,22),'#8e7100');
    line(g,arc(0,0,22),'#fa0500',1.6);
    fill(g,arc(0,0,13),flower);
    fill(g,arc(0,0,9),glass);
    g.restore();
  }
  function tracery(g,centerFlower){
    fill(g,arc(0,0,484),lead);
    fill(g,arc(0,0,468),glass);
    for(let i=0;i<12;i++){
      g.save();g.rotate(i*step);
      // The tips of adjacent arches meet at radius 354 on the bisector.
      line(g,'M-91.6 -342 Q-86 -451 0 -468 Q86 -451 91.6 -342',lead,8);
      line(g,'M0 -405 V0 M-91.6 -342 L0 -405 L91.6 -342',lead,3.8);
      rosette(g);
      g.rotate(step/2);
      line(g,'M0 -354 V-110',lead,3.5);
      g.translate(0,-436);
      fill(g,arc(0,0,34.5),lead);
      for(let j=0;j<3;j++){
        fill(g,arc(0,-13.2,12.75),glass);
        g.rotate(4*step);
      }
      fill(g,arc(0,0,9),glass);
      g.restore();
    }
    if(centerFlower){
      // In the open areas of the monogram, close all 24 spokes against
      // a scalloped central boss instead of leaving bare line ends.
      const medallion=new Path2D();
      const polar=(a,r)=>[r*Math.sin(a),-r*Math.cos(a)];
      medallion.moveTo(...polar(0,121));
      for(let i=0;i<12;i++){
        const a=i*step;
        medallion.quadraticCurveTo(...polar(a+.25*step,144),...polar(a+.5*step,152));
        medallion.quadraticCurveTo(...polar(a+.75*step,144),...polar(a+step,121));
      }
      medallion.closePath();
      fill(g,medallion,glass);
      line(g,medallion,'#690000',3.2);
    }
  }
  const glyph={
    C:'M24 0L44 10V30L28 36V20L21 17L16 21V68L22 71L28 68V54L44 47V78L22 90L0 78V13Z',
    O:'M22 0L44 12V78L22 90L0 78V12Z M16 21V68L22 72L28 68V21L22 17Z',
    L:'M0 9L17 0V70L39 58V78L15 90L0 82Z',
    G:'M22 0L44 12V28L28 35V20L22 17L16 21V69L22 72L29 68V53L22 57V42L44 32V78L22 90L0 78V12Z',
    N:'M0 89V12L22 0L44 12V81L28 89V21L22 17L16 21V81Z',
    E:'M0 12L22 0L44 12V39L16 54V68L22 72L44 60V78L22 90L0 78Z M16 21V38L29 31V20L22 17Z',
    '2':'M0 12L22 0L44 12V43L16 60V69L22 72L44 60V78L22 90L0 78V50L28 33V21L22 17L16 21V32L0 40Z',
    '0':'M21 0L42 12V78L21 90L0 78V12Z M16 21V69L21 72L26 69V21L21 17Z',
    '6':'M0 12L22 0L44 12V24L29 31V21L22 17L16 21V40L30 33L44 41V78L22 90L0 78Z M16 55V68L22 72L28 69V50Z'
  };
  const letters=new Path2D();
  Array.from('COLOGNE2026').forEach((ch,i)=>{
    const a=(i-5)*.13+(i<7?-.004:.029);
    const t=new DOMMatrix().rotate(-a*180/Math.PI).translate(-21.4,359).scale(.974,1.153);
    letters.addPath(path(glyph[ch]),t);
  });
  function typeBed(g){
    const band=new Path2D();
    band.arc(0,0,479,Math.PI/2-.709,Math.PI/2+.688);
    band.arc(0,0,373,Math.PI/2+.688,Math.PI/2-.709,true);
    band.closePath();
    fill(g,band,lead);
    g.save();g.lineJoin='miter';g.miterLimit=2;
    line(g,letters,lead,21);fill(g,letters,lead);
    g.restore();
  }

  // Slightly uneven polygonal cuts run across the bird, independently of the
  // radial mullions behind it. Keep the broad planes around the beak intact.
  const joints=path(`
    M-258 -303 L-190 -224 -191 -150 -267 -94 M-191 -150 L-127 -125 -84 -212
    M-125 -327 L-110 -260 -155 -202 -127 -125 -82 -74 -6 -63
    M-155 -202 L-190 -224 M-82 -74 L-145 -9 -223 -45 -267 -94
    M-104 -192 L44 -237 102 -309 M44 -237 L109 -217 152 -203 142 -311
    M44 -237 L-17 -158 -58 -141 -6 -63 M-17 -158 L109 -205
    M-48 -126 L86 -121 133 -154 M86 -121 L4 -49 M40 -81 L99 -8 23 -3 -6 -63
    M99 -8 L147 34 208 -2 210 -114 306 -103 M144 -119 L116 -63 48 -71
    M208 -2 L265 51 212 128 156 115 147 34 M265 51 L316 50
    M23 -3 L-25 35 -105 28 -145 -9 M-25 35 L-10 113 -74 148 -151 130 -167 68 -105 28
    M-167 68 L-236 91 -301 10 M-236 91 L-267 163 M-10 113 L67 100 99 -8
    M67 100 L103 155 156 115 M-74 148 L-53 220 -119 256 -205 213 -151 130
    M-53 220 L38 218 134 134 212 167 M134 134 L67 100 M38 218 L-10 113
    M38 218 L91 334 M-53 220 L-95 324
  `);
  // Hairline joins in the autograph are clipped to the original handwriting.
  const penJoints=new Path2D();
  for(let row=-4;row<=4;row++){
    for(let col=-5;col<=4;col++){
      const corner=(x,y)=>[x*99+23*Math.sin(19*x+11*y),y*83+19*Math.cos(13*x-7*y)];
      const [x,y]=corner(col,row);
      penJoints.moveTo(...corner(col+1,row));
      penJoints.lineTo(x,y);
      if((col+row)%2===0)penJoints.lineTo(...corner(col,row+1));
    }
  }
  // A long diagonal can project outside the circle at 115% even if its
  // rectangular bounding box fits. Budget for the outer stroke at full zoom.
  const fits=type.fits.map((fit,id)=>{
    const team=CLUBS[roster[id].team];
    const {x,y,k,angle}=fit(1.15),c=k*Math.cos(angle),s=k*Math.sin(angle);
    const drop=team.faze&&!team.teamOnly?Math.min(75,801-fit(1).bottom):0;
    const pts=ink[id].d.match(/\d+/g).map(Number);
    let radius=0;
    for(let i=0;i<pts.length;i+=2){
      const px=x-500+c*pts[i]-s*pts[i+1],py=y+drop-500+s*pts[i]+c*pts[i+1];
      radius=Math.max(radius,Math.hypot(px,py));
    }
    const adjust=Math.min(1,442/radius);
    return (zoom=1)=>{
      const f=fit(zoom*adjust);
      f.y+=drop;f.bottom+=drop;
      return f;
    };
  });
  const cutsTile=document.createElement('canvas');
  function sign(g,id,scale){
    const {x,y,k,angle}=fits[id](scale);
    const p=new Path2D();
    p.addPath(type.shapes[id],new DOMMatrix().translate(x-500,y-500).rotate(angle*180/Math.PI).scale(k));
    const rule=ink[id].rule||'evenodd';
    const spread=(ink[id].rule==='nonzero'?7:3.4)+Math.min(2.6,ink[id].outlinePixels||1.5);
    g.save();
    line(g,p,'#00f',spread+22);
    // Carry the joins through the full pen width, including the added spread.
    const w=g.canvas.width;
    if(cutsTile.width!==w || cutsTile.height!==w){
      cutsTile.width=cutsTile.height=w;
      const cuts=prepare(cutsTile);
      cuts.fillStyle='#0f0';cuts.fillRect(-500,-500,1000,1000);
      line(cuts,penJoints,'rgba(0,0,255,.52)',1.55);
    }
    const inkFilm=g.createPattern(cutsTile,'no-repeat');
    inkFilm.setTransform(new DOMMatrix().translate(-500,-500).scale(1000/w));
    g.fillStyle=inkFilm;g.fill(p,rule);
    line(g,p,inkFilm,spread);
    g.restore();
  }
  function prepare(canvas){
    const g=canvas.getContext('2d'),unit=canvas.width/1000;
    g.setTransform(unit,0,0,unit,unit*500,unit*500);
    g.clearRect(-500,-500,1000,1000);
    g.lineCap=g.lineJoin='round';
    return g;
  }
  function plate(canvas,id,scale,overlay,offset){
    const g=prepare(canvas),top=prepare(overlay);
    const team=CLUBS[roster[id].team];
    const mark=team.mark||new Path2D();
    if(!team.mark)mark.addPath(team.emblem,new DOMMatrix().translate(1,-334).scale(1.55,1.836));
    tracery(g,team.faze);
    fill(g,mark,enamel);
    if(team.facets){
      g.save();g.clip(mark);
      fill(g,team.facets,team.teamOnly?'#1c00e3':'#1500ea');
      g.restore();
    }
    top.save();top.clip(mark,'evenodd');
    line(top,team.joints||joints,lead,team.faze?1.95:2.65);
    top.restore();
    // On the team-only print the unused pen surround carries the polished
    // outer rim, independently of the fine lead lines crossing the enamel.
    line(top,mark,team.teamOnly?'#00f':lead,team.faze?13:11);
    typeBed(g);
    fill(top,letters,glass);
    if(!team.teamOnly)StickerPrint.withOffset(top,offset,()=>sign(top,id,scale));
  }
  const club=CLUBS[roster[0].team];
  const art={plate,shapes:type.shapes,fits,emblem:club.emblem,
    cologne:true,teamFor:id=>CLUBS[roster[id].team]};
  window.EDITIONS.cologne={name:club.faze?'科隆 2026 · FaZe':'2026 科隆 Major',operation:'IEM Cologne Major 2026',
    slogan:club.faze?'FaZe Clan · 科隆 2026 同人设计':'IEM Cologne Major 2026 · 自制签名印花',first:roster[0].name,roster,ink,art};
})();
