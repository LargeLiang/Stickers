// Pigments in RGB cube order (000,100,010,110,001,101,011,111).
// A small palette texture is unnecessary: every surface can vary with tilt.
window.campusFinish=key=>{
  const building=key==='palace';
  const inks=building?
    ['#091b2a','#fff2d0','#ffffff','#ffc058','#135376','#dd4832','#14ac9a','#fffdee']:
    ['#091838','#fff6eb','#ffffff','#ffbd55','#235195','#ff746f','#60c8d6','#fff8c7'];
  const channels=ink=>ink.slice(1).match(/../g).map(s=>parseInt(s,16));
  const rgb=ink=>'vec3('+channels(ink).map(n=>(n/255).toFixed(4)).join(',')+')';
  function fallback(ctx,src){
    const w=src.width,srcData=src.getContext('2d').getImageData(0,0,w,w);
    const v=srcData.data,out=ctx.createImageData(w,w),data=out.data;
    const colors=[inks,
      ['#112151','#d7efff','#ffffff','#dac2ff','#2e5faa','#915fc4','#4cd9ff','#effaff'],
      ['#100d2a','#84ffef','#fff2b9','#ffac74','#224483','#ef4fac','#289ede','#fff5e5']
    ].map(row=>row.map(channels));
    let last=-1;
    const layer=document.createElement('canvas');layer.width=layer.height=w;
    const buf=layer.getContext('2d');
    return (tier,x,y)=>{
      if(last!==tier){
        const [d,s,p,a,b,r,j,h]=colors[tier];
        let seed=149;
        for(let i=0;i<v.length;i+=4){
          if(!v[i+3])continue;
          const u=v[i]/255,f=v[i+1]/255,z=v[i+2]/255;
          const chip=tier===1?((seed=(seed*16807)%2147483647)/2147483647)**8*124:0;
          for(let k=0;k<3;k++){
            const low=(1-f)*((1-u)*d[k]+u*s[k])+f*((1-u)*p[k]+u*a[k]);
            const high=(1-f)*((1-u)*b[k]+u*r[k])+f*((1-u)*j[k]+u*h[k]);
            data[i+k]=low*(1-z)+high*z+chip;
          }
          data[i+3]=v[i+3];
        }
        buf.putImageData(out,0,0);last=tier;
      }
      ctx.clearRect(0,0,w,w);ctx.drawImage(layer,0,0);
      const shift=.28*Math.sin(.021*(x+y));
      const gradient=(colors,alpha,op)=>{
        const fill=ctx.createLinearGradient(w*shift,0,w*(1+shift),w*.58);
        colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
        ctx.globalCompositeOperation=op;ctx.globalAlpha=alpha;ctx.fillStyle=fill;ctx.fillRect(0,0,w,w);
      };
      if(tier===2)gradient(['#fbac33','#82ff7a','#68f6ff','#9077ff','#ff69cd','#ffe992'],.94,'color');
      gradient(['#fff0','#fff0','#fff8','#fff0','#fff0','#fff5','#fff0'],tier ? .49 : .06,'source-atop');
      ctx.globalAlpha=1;
      if(tier===2){ctx.globalCompositeOperation='destination-in';ctx.drawImage(layer,0,0)}
      ctx.globalCompositeOperation='source-over';
    };
  }
  return {extraInks:true,fallback,fragment:`
precision highp float;
uniform vec2 tilt;
uniform float pitch;
uniform int style;
uniform sampler2D plate;
varying vec2 uv;
float rand(vec2 a){
  vec3 p=fract(vec3(a.xyx)*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float shine(float x,float s){return exp(-x*x/(s*s));}
float foilChip(vec2 p,vec2 t){
  float a=rand(floor(p));
  return shine(sin(a*154.+dot(t,vec2(6.,9.))),.19)*(1.-smoothstep(.02,.48,length(fract(p)-.5)))*step(.42,a);
}
vec3 film(float a){
  return .055+1.02*pow(.5+.5*cos(6.283185*(a-vec3(0.,.3333,.6666))),vec3(.87));
}
float heightAt(vec2 pt){
  vec4 p=texture2D(plate,pt);
  return (dot(p.rgb,vec3(.57,.85,.19))-.55*p.g*max(p.b,p.r))*p.a;
}
void main(){
  vec4 p=texture2D(plate,uv);
  if(p.a<.004){gl_FragColor=vec4(0.);return;}
  vec2 q=uv-.5,t=tilt;
  float grain=rand(floor(uv*1720.))-.5;
  float r=length(q),h=.87*q.x-.49*q.y+.67*t.x+.54*t.y;
  float a=.63*q.x+.78*q.y+.65*t.x-.47*t.y;
  float gloss=shine(h-.212,.091)+.63*shine(h+.277,.058);
  float glint=shine(h-.212,.019)+.67*shine(h-.154,.007)+.53*shine(h+.288,.011);
  float f=.48+.245*cos(11.*a+1.)+.12*cos(20.*a+.81);
  float sheen=.038,grainPower=.029,bevelPower=.085;
  vec3 d=${rgb(inks[0])},w=${rgb(inks[1])},pen=vec3(1.),sun=${rgb(inks[3])};
  vec3 b=${rgb(inks[4])},red=${rgb(inks[5])},jade=${rgb(inks[6])},hi=${rgb(inks[7])};
  vec3 lightColor=vec3(.91,.947,1.);
  if(style==0){
    b*=.91+.20*f;
    jade*=.93+.16*f;
  }else if(style==1){
    float chip=rand(floor(uv*371.));
    float flash=foilChip(uv*150.,t)+.77*foilChip(uv*285.,-t.yx);
    vec3 ice=vec3(.58,.916,1.);
    float glitter=.25*chip+.3*f+.34*gloss;
    d=vec3(.041,.071,.19)+vec3(.046,.078,.163)*chip*chip+.14*flash*ice;
    b=mix(vec3(.09,.175,.486),vec3(.176,.621,1.),glitter)+flash*ice;
    jade=mix(vec3(.12,.54,.85),ice,glitter)+1.4*flash*ice;
    red=mix(vec3(.48,.133,.601),vec3(.98,.501,.912),glitter)+flash*ice;
    sun=mix(vec3(.62,.46,.98),vec3(1.,.84,.97),glitter)+.72*flash;
    w=mix(vec3(.54,.76,1.),vec3(1.),glitter)+.52*flash;
    pen=vec3(.94,1.,1.);hi=vec3(.97,1.,1.);
    grainPower=.089;bevelPower=.23;sheen=.20;
  }else{
    float x=.64+.853*q.x+.247*q.y+.69*t.x-.53*t.y+.025*sin(20.*a)+.041*cos(24.*r+2.*t.x);
    vec3 iridescent=film(x),crossFilm=film(.381-.906*q.x+.28*q.y+.58*t.x-.49*t.y);
    d=vec3(.018,.032,.098)+.049*iridescent;
    b=vec3(.039,.143,.316)+.255*iridescent+.116*film(x-.072);
    jade=.73*film(x+.036)+vec3(.025,.116,.197);
    w=mix(iridescent,vec3(1.),.24+.2*gloss+.09*f);
    sun=mix(film(x-.115),vec3(1.,.94,.61),.205+.13*gloss);
    red=film(x+.177)*.87+vec3(.103,.036,.061);
    pen=mix(crossFilm,vec3(1.),.43+.12*f+.08*gloss);
    hi=mix(iridescent,vec3(1.),.79);
    grainPower=.042;bevelPower=.31;sheen=.285;
    lightColor=mix(iridescent,vec3(1.),.72);
  }
  // Trilinear interpolation at antialiased edges of the eight ink regions.
  vec3 low=mix(mix(d,w,p.r),mix(pen,sun,p.r),p.g);
  vec3 high=mix(mix(b,red,p.r),mix(jade,hi,p.r),p.g);
  vec3 c=mix(low,high,p.b);
  vec2 pix=vec2(pitch,0.);
  float edge=dot(vec2(heightAt(uv+pix)-heightAt(uv-pix),heightAt(uv+pix.yx)-heightAt(uv-pix.yx)),
    normalize(vec2(.73,.84)+vec2(-.58,.53)*t));
  float weight=.11+.89*max(max(p.r,p.g),p.b);
  c+=lightColor*(sheen*(.55*gloss+glint)*weight+edge*bevelPower)+grainPower*grain;
  gl_FragColor=vec4(clamp(c,0.,1.)*p.a,p.a);
}`};
};
