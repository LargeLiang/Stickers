// Canvas 2D path. Only the lighting is sampled on a grid. The die, pen,
// glass joints, anti-aliasing and bevels retain the full export resolution.
(() => {
  'use strict';
  const cells=256*64;
  const limit=t=>Math.min(1,Math.max(0,t));
  const band=t=>1/(1+t*t);
  function mix(a,b,f){
    const t=Math.round(256*limit(f)),s=256-t;
    return (((a&0xff00ff)*s+(b&0xff00ff)*t)>>>8&0xff00ff) |
      (((a&0xff00)*s+(b&0xff00)*t)>>>8&0xff00);
  }
  const spectrum=[
    [0,0xee374d],[.13,0xeac9d9],[.24,0xe448bf],[.29,0xaf2c96],
    [.33,0x64526a],[.43,0x196cc2],[.51,0x14a8da],[.56,0x09ad9c],
    [.62,0x08b622],[.75,0x20d600],[.89,0xade800],[.99,0xffe136],
    [1.11,0xff802c],[1.28,0xee374d]
  ];
  function film(t){
    const x=t-1.28*Math.floor(t/1.28);
    let i=1;
    while(i<spectrum.length-1 && spectrum[i][0]<x)i++;
    const [lo,a]=spectrum[i-1],[hi,b]=spectrum[i];
    return mix(a,b,(x-lo)/(hi-lo));
  }
  // FaZe's glass and lettering turn from rose to scarlet and amber.
  // Only the signature uses the full spectrum above.
  function rubyFilm(phase,red){
    const v=.5+.5*Math.cos(2*Math.PI*phase);
    return mix(mix(0xed277f,red,2*v),0xffaf37,2*v-1);
  }

  // Two visible coatings cover almost every antialiased edge. Store the
  // strongest pair and their coverage, along with the local height gradient,
  // in one word per pixel. The die alpha stays separate and never changes.
  function separate(base,overlay,dst){
    const w=base.width,n=w*w;
    const read=c=>c.getContext('2d').getImageData(0,0,w,w).data;
    const b=read(base),o=read(overlay),mask=new Uint32Array(n);
    const h=new Uint8Array(n),panes=new Int8Array(n),weights=new Float32Array(8);
    for(let y=0,k=0;y<w;y++)for(let x=0;x<w;x++,k++){
      const i=k*4;
      dst[i+3]=b[i+3];
      if(!b[i+3])continue;
      const top=o[i+3]/255,under=1-top;
      weights[0]=(255-b[i]-b[i+1]-b[i+2])*under;
      weights[1]=b[i]*under;
      weights[2]=b[i+1]*under;
      weights[3]=b[i+2]*under;
      weights[4]=(255-o[i]-o[i+1]-o[i+2])*top;
      weights[5]=o[i]*top;
      weights[6]=o[i+1]*top;
      weights[7]=o[i+2]*top;
      let a=0,c=1;
      if(weights[c]>weights[a]){a=1;c=0}
      for(let j=2;j<8;j++){
        if(weights[j]>weights[a]){c=a;a=j}
        else if(weights[j]>weights[c])c=j;
      }
      const u=Math.round(126*weights[c]/(weights[a]+weights[c]));
      h[k]=Math.max(0,.64*weights[0]+.09*weights[3]+.54*weights[4]+
        .03*weights[5]+.99*weights[6]+.74*weights[7])*b[i+3]/255;
      // Spatial dithering prevents bands in the green and silver gradients.
      const noise=Math.imul(k^(k>>>8),0x9e3779b1)>>>0;
      let col=Math.min(255,Math.floor(255*x/w+(noise&255)/256));
      const row=Math.min(63,Math.floor(63*y/w+((noise>>>16)&255)/256));
      if(a===5 || c===5)col=x>.584*w?Math.max(149,col):Math.min(148,col);
      mask[k]=row*256+col | a<<14 | c<<17 | u<<20;
      // Behind the crest, small pointed panes brighten independently of
      // the lead outlines. Keep their fine cuts out of the lighting grid.
      if(weights[1]>0){
        const sx=x/w-.5,sy=y/w-.5,r2=sx*sx+sy*sy;
        if(r2>.035 && r2<.117){
          const a=Math.atan2(sy,sx)*48/Math.PI,ray=Math.floor(a);
          const edge=Math.abs(a-ray-.5),r=Math.sqrt(r2);
          const tip=.316+.006*((ray*11)&3)-.045*edge;
          const shade=(ray&1?12:-6)+(r>tip-.043?4:0);
          panes[k]=Math.round(shade*limit((tip-r)*w)*limit((.5-edge)*w*.02)*weights[1]/255);
        }
      }
    }
    const step=Math.max(1,Math.round(w/1200)),stride=w*step;
    const slope=v=>Math.round(Math.min(3,Math.max(-3,v/48)))+3;
    for(let k=0;k<n;k++){
      if(!dst[4*k+3])continue;
      const dx=slope((h[k+step]||0)-(h[k-step]||0));
      const dy=slope((h[k+stride]||0)-(h[k-stride]||0));
      mask[k]|=dx<<26 | dy<<29;
    }
    return {mask,panes};
  }

  // Gold has a narrow polished lip and a wider shoulder on the autograph.
  // Cache both directions, the material and the hammer marks in a single
  // index per pixel. Other finishes don't need this additional plate.
  function goldPlate(mask,panes,w){
    const index=new Uint16Array(mask.length);
    const height=[5,0,0,1,4,0,7,5],reach=Math.max(1,Math.round(.0036*w));
    const at=k=>height[(mask[k]>>>14)&7];
    const scale=112/w;
    for(let y=0,k=0;y<w;y++)for(let x=0;x<w;x++,k++){
      const m=mask[k],mat=(m>>14)&7;
      let shoulder=4;
      if(mat>=6){
        const dx=Math.sign(at(k+reach)-at(k-reach));
        const dy=Math.sign(at(k+w*reach)-at(k-w*reach));
        shoulder+=dx+3*dy;
      }
      const noise=Math.imul(k^(k>>>8),0x9e3779b1)>>>0;
      let grain=noise>>>29;
      if(mat>=1 && mat<=3){
        // Jitter both axes so the hammer marks don't form a tiled grid.
        const cell=Math.floor((x+.13*y)*scale+(noise&255)/260)+
          131*Math.floor((y-.21*x)*scale+((noise>>>12)&255)/260);
        const facet=Math.imul(cell^(cell>>>5),0x66397ca7)>>>29;
        grain=Math.max(0,Math.min(7,(grain+2*facet+1)/3+panes[k]/9))|0;
      }
      index[k]=mat<<13 | (m>>>26)<<7 | shoulder<<3 | grain;
    }
    return {index,offsets:new Uint32Array(65536)};
  }

  // Relight each possible slope only once. The ink border reflects white
  // along the lip, but the tracery and hairline dividers return warm light.
  function goldEdges(offsets,tx,ty,key,teamOnly){
    const angle=Math.atan2(.78-1.65*ty,.61+1.8*tx);
    const lx=Math.cos(angle),ly=Math.sin(angle);
    const texture=[1.2,teamOnly?3.9:.87,teamOnly?3.7:.73,.86,.84,.7,.96,1.23];
    for(let normal=0;normal<64;normal++){
      const dx=(normal&7)-3,dy=(normal>>3)-3;
      const length=Math.hypot(dx,dy),dot=(dx*lx+dy*ly)/(length||1);
      const spec=Math.max(0,dot)**5+.29*Math.max(0,-dot)**8;
      const bevel=limit(.53*length)*((95+68*key)*spec+21*dot-15);
      for(let mat=0;mat<8;mat++){
        const warm=mat===0 || mat===4 || mat===6 || (teamOnly && mat===7);
        const lip=mat===7 ? 1.2 : mat===6 ? .85 : 1;
        for(let wide=0;wide<9;wide++){
          const side=((wide%3)-1)*lx+(Math.floor(wide/3)-1)*ly;
          const light=bevel*lip+side*(mat===7?25:13);
          const id=mat<<13 | normal<<7 | wide<<3;
          for(let j=0;j<8;j++){
            const g=light+(j-3.5)*texture[mat];
            const r=Math.round(g)+128;
            const b=Math.round(warm && g>0 ? .56*g : g)+128;
            offsets[id+j]=r | (Math.round(warm ? .88*g : g)+128)<<9 | b<<18;
          }
        }
      }
    }
  }

  // The moving light box, return and window share coordinates, but the
  // gold ink, graphite surround and dark panes have distinct reflections.
  function illuminateGold(table,offsets,tx,ty,teamOnly,faze,outdoor){
    const key=Math.exp(-30*(tx+.21)**2-38*(ty-.15)**2);
    const dark=Math.exp(-17*(tx-.30)**2-20*(ty+.30)**2);
    const drift=.34*Math.tanh(1.8*ty-2.4*tx)+.39*key-.36*dark;
    goldEdges(offsets,tx,ty,key,teamOnly);
    for(let k=0;k<cells;k++){
      const x=(k&255)/255-.5,y=(k>>8)/63-.5;
      const axis=.91*x-.36*y+1.4*tx-1.15*ty;
      const strip=band(17*(axis+.18)),back=band(9*(axis-.15));
      const box=Math.exp(-13*(tx+.21+.34*x)**2-23*(ty-.15+.29*y)**2);
      const vx=tx+.31*x,vy=-ty+.295*y;
      const windowLight=Math.exp(-35*(vx+.36)**2-28*(vy+.014)**2)+
        Math.exp(-24*(vx-.027)**2-60*(vy-.482)**2);
      const cold=outdoor?limit((vy+.045*Math.sin(13*vx)-.13)/.22):windowLight;
      const diagonal=.50*(y-x);
      const metal=.444+diagonal+drift+.11*strip-.08*back+.04*box;
      const lead=outdoor?mix(mix(0x704313,0xd79a3b,.32+.27*diagonal+.40*drift+.10*strip),0x8c8d60,cold)
        :mix(mix(0x453010,0xe2b768,metal/.8),0xffe087,(metal-.8)*5);
      const joint=mix(0x412a10,lead,teamOnly ? .76 : faze ? .68 : .49);
      const reflection=limit(.04+.59*box+.23*strip+.35*drift+.09*y);
      const slate=outdoor?mix(0x372b1f,0x725646,.29*strip-.83*vy):mix(0x141317,0x49484c,.1+reflection+.36*diagonal);
      const tint=mix(slate,outdoor?0x375174:0x6577a7,cold);
      const hammer=.47+.70*drift+.47*diagonal+.16*strip-.06*back;
      const patina=mix(mix(0x493117,0x926e36,2*hammer),0xe3bb74,2*hammer-1);
      const glass=teamOnly?(outdoor?mix(patina,0x6b6543,cold):patina):tint;
      const crest=teamOnly?mix(0x202332,0x526491,.18+.56*reflection+.94*cold):tint;
      const ink=.70-1.03*x+.12*y+.95*drift+.18*strip-.060*back;
      const pen=outdoor?mix(mix(0x987c35,0xc9ad58,.30-.22*x+.32*drift+.09*strip),0x9ea555,cold)
        :mix(mix(0x97843d,0xfce77d,ink),0xffffce,1.16*(ink-1)+.4*key);
      const rim=teamOnly?mix(lead,0xffde86,.39+.28*strip+.21*box)
        :mix(0x221e24,0x92847c,.16-.13*x+.42*drift+.39*key+.14*key*key+.21*strip-.10*back);
      table[k]=lead;table[k+cells]=glass;table[k+2*cells]=mix(glass,0x08070b,.07);
      table[k+3*cells]=crest;table[k+4*cells]=joint;table[k+5*cells]=tint;
      table[k+6*cells]=pen;table[k+7*cells]=rim;
    }
  }

  function illuminate(table,relief,tier,tx,ty,faze,teamOnly){
    const movement=tx*tx+ty*ty;
    const shift=.64*tx-.43*ty-.53*movement;
    const sweep=.85*tx+.56*ty;
    const sky=limit((-ty-.06)/.53);
    const strength=[3,17,6][tier];
    for(let j=0;j<64;j++){
      const dot=((j&7)-3)*(.5+tx)+((j>>3)-3)*(.78-ty);
      relief[j]=strength*dot*(dot>0?1.52:.58);
    }
    for(let k=0;k<cells;k++){
      const x=(k&255)/255,y=(k>>8)/63;
      const radius=Math.sqrt((x-.5)**2+(y-.43)**2);
      const axis=.82*(x-.5)+.38*(y-.5)+sweep;
      const shine=band((axis+.27)*8)+.36*band((axis-.35)*24);
      let lead,glass,flower,crest,joint,type,pen,rim;
      if(faze && (tier===0 || tier===2)){
        const [deep,red,rose]=faze;
        const upper=limit(1.16-1.25*y-.30*radius);
        lead=mix(0x302a30,0x64595e,.28*shine);
        glass=mix(mix(deep,red,upper*2.95),rose,(upper-.28)*1.52);
        glass=mix(glass,0xffefee,(upper-.66)*2.05);
        crest=mix(0xc90416,0xff201e,.34+.57*upper+.14*shine);
        joint=mix(0x180f14,0x382226,.43*shine);
        if(tier===0){
          flower=mix(rose,0xfffafa,upper);
          type=x>.584?mix(0xff8b88,rose,upper+.22):0xe9e1e0;
        }else{
          const phase=1.76*(x-.5)+.83*(y-.5)-.75*tx+.58*ty+.38*movement;
          const foil=rubyFilm(phase,red);
          glass=mix(glass,foil,limit((radius-.21)*4.4)*(.84-.36*limit((y-.55)*3)));
          flower=mix(rubyFilm(phase+.28+.46*ty,red),rose,.20+.16*shine);
          type=mix(rubyFilm(3.76*(x-.5)-.56+.44*(y-.5)+.84*ty-.91*tx,red),rose,.27+.24*shine);
          if(teamOnly){
            // The large mark has its own, broader red-to-gold grating.
            const flare=.5+.5*Math.cos(2*Math.PI*(.82*(x-.5)-.64*(y-.5)+.14-.75*tx+.58*ty+.38*movement));
            crest=mix(mix(red,0xff5716,flare*1.78),0xffce4d,(flare-.58)*2.38);
          }
        }
      }else if(tier===0){
        const edge=limit(1.02*y+1.55*radius-.64);
        lead=mix(0x3d3b3a,0x545552,.20*shine);
        glass=mix(mix(0xe6eaea,0x73e2cb,edge*1.5),0x19934c,(edge-.34)*1.6);
        flower=mix(glass,0xffffff,.42);
        crest=mix(0xe2e6e6,0x58ae8b,(y-.54)*2.55);
        joint=mix(0x4b5a55,0xa2bcaf,1.2-radius*2.7);
        type=x>.584?mix(0xbcdacf,0x5cb88c,(x-.65)*8):0xe1e2df;
      }else if(tier===2){
        const phase=1.76*(x-.5)+.83*(y-.5)-.75*tx+.58*ty+.38*movement;
        const ripples=.5+.5*Math.cos(2*Math.PI*phase);
        const green=mix(0x047626,0x12d2bc,.55+.34*ripples+.6*(.6-y));
        lead=mix(0x3f3d3c,0x646768,.36*shine);
        glass=mix(0xd1e4e2,green,3.55*radius+y*.48-.72);
        flower=mix(0x05a77d,0x0dc7b7,.5*ripples+.25*shine);
        crest=mix(0xdae1e0,0x56b799,(y-.48)*2.6);
        joint=mix(0x435953,0xaccdc4,1.15-radius*2.6);
        type=mix(green,0xbafef6,.38*band((x-.63+.28*tx)*23)+.13*shine);
      }else{
        // A single moving environment with different reflectance for the
        // recessed panes, the plated frame, the pen and its grey surround.
        const ex=x-.5+1.11*tx,ey=y-.5+.99*ty;
        const panel=Math.exp(-5*(ex+.05)**2-24*(ey+.30)**2);
        const skyLight=Math.exp(-5*(ex-.15)**2-31*(ey-.43)**2);
        const lamp=Math.exp(-19*(ex+.39)**2-17*(ey+.37)**2);
        const power=limit(.35+.53*ty-.39*tx+.53*panel-.13*(x-.5)-.32*movement);
        const light=limit(.72+.21*power-.52*movement+.30*ty+.45*lamp);
        const buff=limit(.29+.72*power+.21*panel+.58*lamp+.21*skyLight-.29*(x-.5));
        const pool=.32*y+.06+.14*Math.sin(5*axis)+.35*shine+.42*skyLight;
        lead=mix(0x1e202a,0x9f999a,.53*buff+.1*lamp);
        if(faze){
          const [deep,red,rose]=faze;
          glass=mix(mix(0x300414,deep,.58),red,.74*pool+.12*power);
          glass=mix(glass,0xe45061,.36*sky+.18*skyLight);
          if(teamOnly)glass=mix(0x0c060c,glass,.33+.24*power);
          flower=mix(glass,0x440517,.33);
          crest=mix(0x940317,0xff171a,.52*power+.48*buff+(teamOnly ? .53 : .31));
          crest=mix(crest,rose,.31*lamp+.23*shine);
          joint=mix(0x33303b,0xebe6e2,.46*buff+.46*shine);
          type=mix(glass,0xff685b,.43+.31*shine);
        }else{
          glass=mix(0x003331,0x10c8a0,pool);
          glass=mix(glass,0x04c2b5,.59*sky);
          flower=mix(glass,0x007769,.2);
          crest=mix(0x143f49,glass,.38);
          joint=mix(0x32323d,0xb6ac9e,.14+.43*shine);
          type=mix(glass,0x55ead3,.28+.37*shine);
        }
        pen=mix(0x464a54,0xfff7ee,light);
        rim=teamOnly?mix(0x757074,0xfaf1eb,.52*buff+.18*panel+.16*sky):mix(0x434248,0xaca3a0,.75*buff+.12*shine);
      }
      if(tier===0){
        pen=mix(0xf4f0ef,0xfffdfb,.5*shine);
        rim=0x3d3839;
      }else if(tier===2){
        pen=mix(film(x+shift+(y-.5)*(.044+.26*tx-.16*ty)),0xffffff,.055*shine);
        rim=mix(0x343133,0x4d474c,.47*shine);
      }
      table[k]=lead;table[k+cells]=glass;table[k+2*cells]=flower;table[k+3*cells]=crest;
      table[k+4*cells]=joint;table[k+5*cells]=type;table[k+6*cells]=pen;table[k+7*cells]=rim;
    }
    const diffuse=limit(1-.17*movement+.078*ty-.033*tx);
    if(diffuse<1)for(let i=0;i<table.length;i++)table[i]=mix(0,table[i],diffuse);
  }

  window.cologneFallback=(ctx,base,overlay,club)=>{
    const w=base.width,frame=ctx.createImageData(w,w),pixels=frame.data;
    const {mask,panes}=separate(base,overlay,pixels);
    const table=new Uint32Array(cells*8),relief=new Int16Array(64);
    const faze=club?.faze ? (club.tints?.map(([r,g,b])=>
      Math.round(255*r)<<16 | Math.round(255*g)<<8 | Math.round(255*b)) ?? [0x62010d,0xf2081f,0xffbcc0]) : null;
    let gold;
    return (tier,rx,ry,outdoor=false)=>{
      const tx=Math.sin(ry*Math.PI/180),ty=Math.sin(rx*Math.PI/180);
      if(tier===3){
        gold??=goldPlate(mask,panes,w);
        const {index,offsets}=gold;
        illuminateGold(table,offsets,tx,ty,!!club?.teamOnly,faze,outdoor);
        for(let k=0,i=0;k<mask.length;k++,i+=4){
          if(!pixels[i+3])continue;
          const m=mask[k],weight=(m>>>20)&63,light=offsets[index[k]];
          let rgb=table[m&0x1ffff];
          if(weight)rgb=mix(rgb,table[(m&0x3fff)|((m>>>3)&0x1c000)],weight/126);
          pixels[i]=(rgb>>16)+(light&511)-128;
          pixels[i+1]=((rgb>>8)&255)+((light>>>9)&511)-128;
          pixels[i+2]=(rgb&255)+(light>>>18)-128;
        }
        ctx.putImageData(frame,0,0);
        return;
      }
      illuminate(table,relief,tier,tx,ty,faze,!!club?.teamOnly);
      const paneLight=Math.round(256*[.84,.47,1][tier]*(1-.41*tx+.17*ty));
      for(let k=0,i=0;k<mask.length;k++,i+=4){
        if(!pixels[i+3])continue;
        const m=mask[k],weight=(m>>>20)&63,glint=relief[m>>>26]+((panes[k]*paneLight+128)>>8);
        let rgb=table[m&0x1ffff];
        if(weight)rgb=mix(rgb,table[(m&0x3fff)|((m>>>3)&0x1c000)],weight/126);
        pixels[i]=(rgb>>16)+glint;
        pixels[i+1]=((rgb>>8)&255)+glint;
        pixels[i+2]=(rgb&255)+glint;
      }
      ctx.putImageData(frame,0,0);
    };
  };
})();
