// Three plate channels encode eight inks. The fourth finish goes through the
// shared gold environment in material.js using the same eight separations.
(() => {
  function finish(crest){
    const colors=[
      // night, silver, signature, brass, purple, star, periwinkle, porcelain
      crest ? ['#180b2c','#f8efff','#ffffff','#ffdc96','#691574','#e86896','#a379dd','#fffaff']
            : ['#180c2e','#e5ceff','#fffdf9','#ffc66a','#712083','#f33345','#9372e6','#fff6e0'],
      ['#130d37','#d0deff','#fffaff','#efb7ff','#4d309f','#ff597c','#ad7bff','#f5feff'],
      ['#110d2c','#64efef','#fff3a3','#fc96fa','#5b1f93','#ff7956','#6591ff','#fff4ea']
    ].map(row=>row.map(s=>s.slice(1).match(/../g).map(h=>parseInt(h,16))));
    // Cache the tint for the current material, moving only the reflection in
    // software. Transparent pixels stay outside the clipped light bands.
    function fallback(ctx,src){
      const n=src.width, plate=src.getContext('2d').getImageData(0,0,n,n).data;
      const layer=document.createElement('canvas');
      layer.width=layer.height=n;
      const g=layer.getContext('2d'),img=g.createImageData(n,n);
      let last=-1;
      return (style,x,y)=>{
        if(style!==last){
          const [d,w,p,a,b,r,j,h]=colors[style];
          let seed=1902;
          for(let i=0;i<plate.length;i+=4){
            if(plate[i+3]<2)continue;
            const u=plate[i]/255,v=plate[i+1]/255,z=plate[i+2]/255;
            const glint=style===1?((seed=seed*16807%2147483647)/2147483647)**11*156:0;
            for(let k=0;k<3;k++){
              const front=(d[k]*(1-u)+w[k]*u)*(1-v)+(p[k]*(1-u)+a[k]*u)*v;
              const back=(b[k]*(1-u)+r[k]*u)*(1-v)+(j[k]*(1-u)+h[k]*u)*v;
              img.data[i+k]=front*(1-z)+back*z+glint;
            }
            img.data[i+3]=plate[i+3];
          }
          g.putImageData(img,0,0);last=style;
        }
        ctx.clearRect(0,0,n,n);
        ctx.drawImage(layer,0,0);
        const dx=n*Math.sin(.022*(y+x*.68))*.33;
        function wash(stops,op,alpha){
          const ramp=ctx.createLinearGradient(dx,0,dx+n,n*.34);
          stops.forEach((s,i)=>ramp.addColorStop(i/(stops.length-1),s));
          ctx.globalCompositeOperation=op;ctx.globalAlpha=alpha;ctx.fillStyle=ramp;ctx.fillRect(0,0,n,n);
        }
        ctx.save();
        if(style===2){
          wash(['#fff980','#52ffda','#51baff','#ac69ff','#ff60bf','#ffd464'],'color',.88);
          ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-in';ctx.drawImage(layer,0,0);
        }
        wash(['#fff0','#fff0','#fffb','#fff0','#fff0','#fff5','#fff0'],'source-atop',style ? .47 : .065);
        ctx.restore();
      };
    }
    const ink=colors[0].map(c=>'vec3('+c.map(n=>(n/255).toFixed(4))+')');
    return {extraInks:true,fallback,fragment:`
precision highp float;
const bool shield=${crest};
varying vec2 uv;
uniform vec2 tilt;
uniform float pitch;
uniform int style;
uniform sampler2D plate;
float hash(vec2 s){
  vec3 v=fract(vec3(s.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float gaussian(float f,float w){return exp(-f*f/(w*w));}
float flake(vec2 s,vec2 t){
  float i=hash(floor(s));
  return gaussian(sin(146.75*i+dot(t,vec2(6.1,-4.25))),.22)
    *(1.-smoothstep(.09,.5,length(fract(s)-.5)))*step(.39,i);
}
vec3 film(float a){
  return .045+1.08*pow(.5+.5*cos(6.2831853*(a-vec3(0.,.33333,.66667))),vec3(.9));
}
float relief(vec2 at){
  vec4 p=texture2D(plate,at);
  return p.a*(.12+dot(p.rgb,vec3(.46,.88,.19))-.57*p.g*max(p.r,p.b));
}
void main(){
  vec4 m=texture2D(plate,uv);
  if(m.a<.004){gl_FragColor=vec4(0.);return;}
  vec2 q=uv-.5,t=tilt;
  float f=dot(q,vec2(.79,-.56))+.81*t.x+.49*t.y;
  float a=dot(q,vec2(.78,.62))+.56*t.x-.56*t.y;
  float glint=gaussian(f-.277,.018)+.6*gaussian(f-.222,.007)+.7*gaussian(f+.304,.012);
  float lobe=gaussian(f-.268,.097)+.67*gaussian(f+.305,.083);
  float diff=.45+.275*cos(a*10.+.25)+.14*cos(22.*a-.5);
  float grain=hash(floor(uv*1860.))-.5;
  float intensity=.03,noise=.026,bevel=.045;
  vec3 dark=${ink[0]},silver=${ink[1]},pen=${ink[2]},brass=${ink[3]};
  vec3 enamel=${ink[4]},star=${ink[5]},glaze=${ink[6]},white=${ink[7]};
  vec3 light=vec3(.92,.93,1.);
  if(style==0){
    enamel*=.9+.22*diff;
    glaze*=.95+.11*diff;
  }else if(style==1){
    float spark=flake(uv*126.,t)+.84*flake(uv*267.,-t.yx);
    float grit=hash(floor(uv*403.));
    float chip=hash(floor(uv*231.));
    float lit=.26*grit+.14*chip+.32*lobe+.30*diff;
    vec3 ice=vec3(.82,.81,1.);
    dark=vec3(.045,.032,.15)+vec3(.105,.065,.18)*grit*grit+.24*ice*spark;
    silver=mix(vec3(.54,.54,.97),vec3(1.),lit+.17)+.54*spark;
    brass=mix(vec3(.8,.41,1.),vec3(1.,.98,1.),lit)+.78*ice*spark;
    enamel=mix(vec3(.23,.034,.465),vec3(.64,.31,.957),lit)+.18*vec3(.16,.4,1.)*chip+1.6*spark*ice;
    glaze=mix(vec3(.415,.296,.96),vec3(.64,.97,1.),lit)+1.31*spark*ice;
    star=vec3(1.,.27,.52)+.23*lit;
    pen=vec3(.984,.975,1.);
    white=vec3(.93,.99,1.);
    intensity=.234;noise=.102;bevel=.26;
  }else{
    // Curved grating follows the sky. The raised signature has a second
    // diffraction axis, so that a highlight traverses it in reverse.
    float rad=length(q+vec2(0.,.055));
    float ph=.687+.787*q.x+.177*q.y+.65*t.x-.45*t.y
             +.038*sin(20.*rad+2.*t.y)+.021*sin(14.*a);
    vec3 hue=film(ph),echo=film(.34-1.07*q.x+.41*q.y+.75*t.x-.57*t.y);
    dark=vec3(.034,.014,.095)+.052*hue;
    enamel=vec3(.185,.03,.369)+.275*hue+.052*diff;
    glaze=.72*film(ph-.06)+vec3(.078,.086,.232);
    silver=mix(hue,vec3(1.),.19+.18*lobe+.09*diff);
    brass=mix(film(ph+.076),vec3(1.,.97,.82),.13+.19*lobe);
    star=vec3(1.,.195,.24)+vec3(.0,.28,.48)*hue;
    pen=mix(echo,vec3(1.),.33+.11*diff+.10*lobe);
    white=mix(hue,vec3(1.),.79);
    light=mix(hue,vec3(1.),.61);noise=.045;bevel=.296;intensity=.31;
  }
  if(shield){
    if(style==1){
      enamel*=vec3(.91,.76,.94);
      silver=mix(silver,vec3(.99,.98,1.),.48);
    }else if(style==2){
      float x=.68+.87*q.x+.21*q.y+.60*t.x-.52*t.y+.037*sin(a*17.);
      vec3 arc=film(x),flash=film(.50-2.32*q.x+.31*q.y+.64*t.x-.5*t.y);
      enamel=vec3(.172,.017,.268)+.176*arc+.064*diff;
      silver=mix(arc,vec3(.99,.96,1.),.33+.25*lobe);
      white=mix(film(x-.055),vec3(1.),.71+.13*lobe);
      pen=mix(flash,vec3(1.),.17+.1*diff+.11*lobe);
      brass=mix(film(x+.1),vec3(1.),.2+.2*lobe);
    }
  }
  vec3 base=mix(mix(dark,silver,m.r),mix(pen,brass,m.r),m.g);
  vec3 top=mix(mix(enamel,star,m.r),mix(glaze,white,m.r),m.g);
  vec3 c=mix(base,top,m.b);
  vec2 dp=vec2(pitch,0.);
  vec2 normal=vec2(relief(uv+dp)-relief(uv-dp),relief(uv+dp.yx)-relief(uv-dp.yx));
  float rim=dot(normal,normalize(vec2(.72,.83)+vec2(-.55,.53)*t));
  float gloss=(.1+.9*max(max(m.r,m.g),m.b))*(.56*lobe+glint);
  c+=light*(gloss*intensity+rim*bevel)+grain*noise;
  gl_FragColor=vec4(clamp(c,0.,1.)*m.a,m.a);
}`};
  }
  window.njuFinish=finish(false);
  window.njuCrestFinish=()=>finish(true);
})();
