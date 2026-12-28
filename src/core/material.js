// Directional lighting, spectral diffraction and glitter. The controls are physical tilts in degrees.
(() => {
const vertex = `
attribute vec2 pt;
varying vec2 uv;
void main(){
  gl_Position=vec4(pt,0.,1.);
  uv=vec2(pt.x,-pt.y)*.5+.5;
}`;
const fragment = `
precision highp float;
uniform vec2 tilt;
uniform float pitch;
uniform int style;
uniform bool red;
uniform sampler2D plate;
varying vec2 uv;
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float peak(float x, float w){return exp(-x*x/(w*w));}
vec3 spectrum(float phase){
  vec3 p=.5+.5*cos(6.283185*(phase-vec3(0.,.333,.667)));
  return .065+1.05*pow(p,vec3(.82));
}
float sparkle(vec2 p,vec2 t){
  vec2 cell=floor(p);
  vec2 pos=fract(p)-.5;
  float seed=hash(cell);
  float light=peak(sin(seed*175.4+6.*t.x+7.*t.y),.18);
  return light*(1.-smoothstep(.1,.47,length(pos)))*step(.48,seed);
}
void main(){
  vec4 p=texture2D(plate,uv);
  if(p.a<.005){gl_FragColor=vec4(0.);return;}
  vec2 q=uv-.5;
  vec2 t=tilt;
  float grain=hash(floor(uv*1360.))-.5;
  float s=dot(q,vec2(.86,-.52))-.225+.94*t.x+.63*t.y;
  float spec=peak(s,.12)+.5*peak(s+.48,.06);
  float shine=peak(s,.024)+.6*peak(s-.058,.009);
  float diffuse=.5+.5*cos(5.*q.y+1.1+dot(t,vec2(2.,3.)));
  float axis=dot(q,vec2(.64,.73))+.74*t.x-.57*t.y;
  float angle=atan(q.y+.09,q.x+.00001);
  float fine=sin(1360.*axis)*.02;
  vec3 metal,signet,enamel,reflection=vec3(0.);
  vec3 ground=mix(vec3(.013,.019,.038),vec3(.074,.091,.142),diffuse);
  float metalMask=p.r,ink=p.g,coat=p.b,blank=max(0.,1.-p.r-p.g-p.b);
  float grainPower=.04;
  if(red && style==0){
    ground=vec3(.054,.015,.021);
    metal=mix(vec3(1.,.088,.041),vec3(.895,.027,.052),smoothstep(.1,.55,uv.y));
    if(uv.y>.676 && uv.y<.796)metal=vec3(1.,.953,.889);
    enamel=vec3(.92,.85,.79)+.08*diffuse;
    signet=vec3(1.,.993,.95);
    reflection+=.03*spec;
  } else if(red && style==1){
    float grit=hash(floor(uv*340.));
    float flash=sparkle(uv*151.,t)+.7*sparkle(uv*248.,-t.yx);
    vec3 spark=vec3(1.,.84,.69);
    metal=mix(vec3(.69,.032,.095),vec3(1.,.501,.278),.46*grit+.26*diffuse+.35*spec);
    if(uv.y>.676 && uv.y<.796)metal=mix(vec3(.99,.50,.33),vec3(1.,.94,.85),.3+.28*spec+.38*grit);
    if(uv.y>=.798 && uv.y<.84)metal=mix(metal,vec3(1.,.56,.24),.64);
    metal+=flash*spark*1.85;
    enamel=mix(vec3(.88,.074,.18),vec3(1.,.77,.61),.41*diffuse+.46*grit)+flash*spark;
    ground=vec3(.062,.013,.023)+vec3(.34,.017,.035)*pow(grit,2.)+.37*flash*spark;
    signet=vec3(1.,.951,.882)+.22*spec;
    reflection+=(.145*spec+.24*shine)*spark;
    grainPower=.11;
  } else if(red && style==2){
    // Reflect the two cut foil wings around a glowing, warmer centre.
    float u=abs(q.x)+.54*q.y;
    float ph=.055+.77*q.x+.16*q.y+.04*sin(24.*u+3.*t.y)+.64*t.x-.48*t.y;
    float facets=fract(9.*(q.x+q.y*.81)+.67*t.x);
    if(uv.y>.665)ph=.024+.26*q.x+.025*floor(facets*4.)+.58*t.x-.39*t.y;
    vec3 rainbow=spectrum(ph);
    metal=rainbow*(.97+.19*diffuse+fine)+vec3(.085,.028,.022);
    metal=mix(metal,vec3(1.,.96,.85),.29*peak(s+.18,.034)+.42*shine);
    float ph2=.075-.75*q.x+.25*q.y-.75*t.y+.42*t.x;
    signet=mix(spectrum(ph2),vec3(1.,.97,.89),.44+.24*spec);
    enamel=mix(vec3(.065,.037,.087),vec3(.235,.122,.15),diffuse)+.17*rainbow;
    enamel+=vec3(.43,.36,.39)*spec;
    ground=vec3(.035,.021,.034)+vec3(.07,.02,.04)*diffuse+.037*rainbow;
    reflection+=(.25*spec+.31*shine)*(.26+.74*(metalMask+ink))*mix(vec3(1.),rainbow,.33);
    grainPower=.056;
  } else if(style==0){
    // Opaque offset inks. Preserve the saturated blue of the supplied vertical poster.
    ground=vec3(.018,.034,.115);
    metal=mix(vec3(.18,.40,.99),vec3(.13,.28,.84),smoothstep(.0,.5,q.y+.13));
    if(uv.y>.676)metal=vec3(1.,.925,.048);
    enamel=vec3(.99,.875,.036)+.07*diffuse;
    signet=vec3(.99,.99,.975);
    reflection+=.04*spec;
  } else if(style==1){
    // Crushed silver flakes over a cobalt base.
    float grit=hash(floor(uv*340.));
    float flash=sparkle(uv*151.,t)+.7*sparkle(uv*248.,-t.yx);
    vec3 ice=vec3(.55,.78,1.);
    metal=mix(vec3(.10,.22,.64),ice,.28+.28*spec+.39*grit)+vec3(flash*1.7);
    enamel=mix(vec3(.24,.38,.95),vec3(.68,.91,1.),.65*diffuse+.3*grit)+.86*flash;
    signet=vec3(.86,.93,1.)+.5*spec;
    ground=vec3(.019,.032,.12)+vec3(.024,.061,.18)*grit+.25*flash;
    reflection+=(.08*spec+.16*shine)*ice;
    grainPower=.11;
  } else {
    // Separate grating directions for the engraved foil and the overprinted name.
    float ph=.663+.967*axis+.041*sin(angle*3.+2.*t.x)+.033*sin(19.*axis);
    float bars=fract(9.*(q.x*.92+q.y*.35)+.7*t.x);
    if(uv.y>.665)ph=.48+.26*q.x+.025*floor(bars*4.)+.58*t.x-.39*t.y;
    vec3 rainbow=spectrum(ph);
    metal=rainbow*(.93+.14*diffuse+.11*spec+fine)+.09*vec3(.67,.72,1.);
    metal=mix(metal,vec3(1.),.24*peak(s+.18,.032)+.36*shine);
    float ph2=.492-.67*q.x+.25*q.y-.75*t.y+.42*t.x;
    signet=mix(spectrum(ph2),vec3(.91,1.,1.),.44+.24*spec);
    enamel=mix(vec3(.071,.079,.122),vec3(.21,.25,.33),diffuse)+.07*rainbow;
    enamel+=vec3(.29,.32,.4)*spec;
    reflection+=(.24*spec+.33*shine)*mix(.3,1.,metalMask+ink)*mix(vec3(1.),rainbow,.27);
    ground+=rainbow*.036;
    grainPower=.065;
  }
  // Keep the small type and its negative space readable at grazing angles.
  if(uv.y>.66){
    ground*=.53;
    metal=mix(metal,vec3(1.,.96,.86),style==0?.04:.12);
    if(uv.y>.799 && uv.y<.855)metal=mix(metal,vec3(1.),style==0?.1:.21);
    reflection*=.58;
  }
  // A narrow bevel on ink creates a moving polished edge.
  vec2 dp=vec2(.81,.96)*pitch;
  vec3 bevel=texture2D(plate,uv+dp).rgb-texture2D(plate,uv-dp).rgb;
  vec3 col=metal*metalMask+signet*ink+enamel*coat+ground*blank;
  float b=dot(bevel,vec3(.135,.28,.17))*(style==0?.2:1.);
  vec2 light=(q-vec2(.21,-.21)+vec2(.89,-.71)*t);
  float hot=exp(-42.*dot(light,light));
  col+=reflection+grainPower*grain+b+hot*(style==0?.05:.39)*(.23+.77*(ink+metalMask));
  gl_FragColor=vec4(clamp(col,0.,1.)*p.a,p.a);
}`;
// Gold is a separate finish shared by all the dies. The sides of an
// embossed line see a different light from its flat face. In particular,
// the cut lines in the dark enamel can glint even when the rim is in shade.
const goldFragment=`
precision highp float;
uniform vec2 tilt;
uniform float pitch;
uniform bool outdoor, cologne, teamOnly, extraInks;
uniform sampler2D plate, overprint;
varying vec2 uv;
float sat(float x){return clamp(x,0.,1.);}
float light(vec2 p){return exp(-dot(p,p));}
float hash(vec2 p){
  vec3 u=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  u+=dot(u,u.yzx+33.33);
  return fract((u.x+u.y)*u.z);
}
float cloud(vec2 p){
  vec2 x=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(x),hash(x+vec2(1.,0.)),f.x),
             mix(hash(x+vec2(0.,1.)),hash(x+1.),f.x),f.y)-.5;
}
float hollow(vec3 p){return max(0.,1.-p.r-p.g-p.b);}
float profile(vec4 p,vec4 o){
  if(cologne){
    float base=.12+.48*hollow(p.rgb)+.073*p.b;
    return p.a*(base*(1.-o.a)+.61*o.a-.50*o.r+.43*o.g+.057*o.b);
  }
  if(extraInks)return p.a*(.10+.49*p.r+.92*p.g+.13*p.b-.65*p.g*max(p.r,p.b));
  return p.a*(.13+.50*p.r+.94*p.g+.16*p.b);
}
float heightAt(vec2 pos){
  return profile(texture2D(plate,pos),cologne?texture2D(overprint,pos):vec4(0.));
}
vec4 neighbors(vec2 pos,float w){
  vec2 d=vec2(w,0.);
  return vec4(heightAt(pos+d),heightAt(pos-d),heightAt(pos+d.yx),heightAt(pos-d.yx));
}
vec3 gilt(float e){
  vec3 c=mix(vec3(.202,.137,.057),vec3(.691,.513,.242),smoothstep(.0,.58,e));
  c=mix(c,vec3(1.,.820,.454),smoothstep(.52,.94,e));
  return mix(c,vec3(1.,.991,.823),smoothstep(.92,1.43,e));
}
void main(){
  vec4 p=texture2D(plate,uv);
  if(p.a<(extraInks?.004:.002)){gl_FragColor=vec4(0.);return;}
  vec4 o=cologne?texture2D(overprint,uv):vec4(0.);
  vec2 q=uv-.5;
  float h=profile(p,o);
  vec4 n=neighbors(uv,pitch);
  vec4 shoulder=neighbors(uv,max(.0031,2.*pitch));
  vec2 g=n.xz-n.yw, lip=shoulder.xz-shoulder.yw;
  float cavity=max(0.,dot(shoulder,vec4(.25))-h);
  float crown=h-dot(n,vec4(.25));
  float grain=hash(floor(uv*1770.))-.5;
  // Rolled metal has a coarse undulation and a finer, directional crease.
  // Both are fixed to the artwork. Only their reflected scene travels.
  float skin=cloud(uv*37.)+.52*cloud(uv*82.);
  float fold=cloud(vec2(uv.x*92.,uv.y*211.)+skin*1.83);
  float peen=cloud(uv*165.+vec2(fold,skin)*.78);
  float tooth=cloud(uv*352.+skin*1.73);
  float fleck=.53*fold+.45*peen+.28*tooth;
  float foil=.60*skin+.40*fleck;
  float incidence=dot(tilt,tilt);
  vec2 view=vec2(tilt.x,-tilt.y);
  vec2 e=view+q*vec2(.31,.295)+vec2(.014,-.012)*foil;
  vec2 rag=e+vec2(.035*peen+.023*skin,.032*fold+.018*tooth);
  vec2 key=normalize(vec2(.78,.86)+vec2(-.97,.84)*tilt);
  // Rectangular cool skylight and warm strip lights reflected by the die.
  float studio=light((e-vec2(-.255,.131))*vec2(3.66,3.4));
  float left=light((e-vec2(-.343,-.024))*vec2(6.0,3.15));
  float rail=light((e-vec2(.54,-.246))*vec2(4.15,5.3));
  float bounce=light((e-vec2(.203,.57))*vec2(3.1,5.8));
  float pin=light((e+vec2(.186,.199))*vec2(11.,10.));
  float bank=light((e+vec2(.221,.219))*vec2(6.12,6.09));
  float noon=light((e-vec2(.395,.224))*vec2(8.,6.5));
  float cold=light((rag-vec2(-.36,-.014))*vec2(7.5,5.7))
             +.87*light((rag-vec2(.027,.482))*vec2(4.85,7.93));
  float panel=1.-smoothstep(.059,.085,abs(rag.x+.387+.13*rag.y));
  panel*=1.-smoothstep(.121,.162,abs(rag.y-.007));
  float sheen=light((rag-vec2(-.513,.106))*vec2(15.,13.))
            +light((rag-vec2(.261,.133))*vec2(12.,16.));
  float silver=light((rag+vec2(.162,.219))*vec2(12.,12.))+.42*sheen;
  float grazing=smoothstep(.46,1.1,incidence);
  float wash=.169+.63*studio+.09*left+.49*rail+.39*bounce+.31*noon
             +.251*e.y-.16*e.x+.085*grazing;
  float exposure=.122+.68*studio+.186*left+.49*bank+.49*rail+.31*bounce+.23*noon-.075*incidence;
  float glint=1.14*pin+.44*bank+.21*noon;
  float foilLight=wash+.373*bank+.21*pin+.012*grain+.027*foil;
  vec3 metal=gilt(foilLight);
  vec3 ink=mix(vec3(.511,.425,.186),vec3(.991,.909,.480),smoothstep(-.11,.66,exposure));
  ink=mix(ink,vec3(1.,1.,.791),smoothstep(.61,1.19,exposure+.54*glint));
  ink+=vec3(.063,.065,.104)*(foil+.33*grain)+.072*pin;
  vec3 band=mix(vec3(.098,.094,.108),vec3(.464,.432,.440),sat(.16+.65*exposure+.27*glint));
  vec3 enamel=vec3(.042,.040,.049)+vec3(.242,.232,.235)*sat(.93*wash+.095*bank);
  enamel+=vec3(.132,.180,.278)*cold+vec3(.093,.122,.217)*panel;
  enamel+=vec3(.335,.225,.173)*sheen+vec3(.057,.063,.097)*rail;
  vec3 hammered=gilt(wash+.23*bank+.104*foil+.033*grain)*vec3(.85,.836,.793);
  hammered+=vec3(.345,.317,.257)*sat(.53*cold+.38*panel+sheen+.35*silver);
  if(outdoor){
    float sky=smoothstep(.13,.35,rag.y+.045*sin(rag.x*13.));
    float wall=smoothstep(.095,.292,-e.y+.043*e.x);
    float palm=light((rag-vec2(-.30,.016))*vec2(4.7,6.4));
    float sun=light((rag-vec2(-.461,-.173))*vec2(8.,10.));
    float sand=light((e-vec2(.619,-.183))*vec2(4.2,3.8))+.42*wall;
    vec3 warm=vec3(.215,.165,.116)+.142*wall+.085*sand+.115*palm;
    enamel=mix(warm,vec3(.155,.263,.406)+.122*e.y+.12*palm,sky);
    enamel+=.42*sun+(.04+.067*sky)*foil;
    metal=mix(gilt(.422+.214*wall+.066*sand+.036*foil),vec3(.57,.577,.377),sky*.88)+.21*sun;
    ink=mix(vec3(.636,.535,.219)+.128*wall,vec3(.620,.637,.325),sky)+.036*foil+.12*sun;
    band=mix(vec3(.206,.164,.142)+.052*wall,vec3(.086,.165,.259),sky);
    hammered=mix(vec3(.4,.266,.118)+.15*wall,vec3(.412,.398,.276),sky)+.114*foil+.37*sun;
    exposure=.15+.33*wall+.28*palm;
    glint=.49*sun;
  }
  // Hammered cells break up a rectangular reflection. It is much
  // broader on the antique foil than on the nearly black glazed panes.
  vec2 dimple=vec2(fold+.65*peen,peen-.53*fold)+vec2(tooth,grain)*.24;
  vec2 glassRay=e+.041*dimple;
  float skylight=light((glassRay+vec2(.210,.032))*vec2(9.,9.));
  float textureLight=light((e+.089*dimple+vec2(.145,.041))*vec2(8.,8.));
  float fiber=cloud(vec2(uv.x*182.,uv.y*295.)+1.48*dimple+skin);
  float pits=smoothstep(.008,.74,peen+.49*fold+.4*fiber+.20*tooth);
  float sparkle=(.092+.87*pits)*textureLight*(outdoor?.57:1.);
  float pattern=cloud(uv*7.3)+.5*cloud(uv*17.);
  float shade=sat(.28+.86*pattern+.37*skin);
  hammered+=vec3(.89,.88,.81)*sparkle*(.16+.83*shade)+.047*pattern;
  hammered+=.032*skin+.04*fiber+.18*(pits-.23)*sat(cold+.7*bank);
  enamel+=vec3(.121,.154,.197)*skylight+.116*sparkle*shade+.15*(pits-.23)*(panel+.67*cold+.39*bank);
  if(!outdoor){
    metal+=vec3(.186,.164,.131)*skylight;
    enamel+=vec3(.087,.086,.085)*studio;
  }
  float scratch=.007*grain+.009*skin+.009*fleck;
  enamel+=scratch+(.028+.095*silver+.065*cold)*fleck;
  hammered+=scratch+.036*fleck+.068*silver;
  vec3 dark=mix(enamel,vec3(.047,.042,.051),.46);
  vec3 col;
  if(cologne){
    float solder=max(0.,o.a-o.r-o.g-o.b);
    vec3 pane=teamOnly?hammered:enamel;
    vec3 crest=teamOnly?enamel*vec3(.85,.94,1.03)+vec3(.034,.045,.084)
                       :enamel+vec3(.014,.012,.009)+.017*fold;
    vec3 seam=mix(metal*.91,vec3(.995,.872,.591),teamOnly?.12:.024);
    vec3 base=(p.r+p.g)*pane+p.b*crest+hollow(p.rgb)*metal;
    col=base*(1.-o.a)+solder*seam+o.r*enamel+o.g*ink+o.b*(teamOnly?metal:band);
  }else if(extraInks){
    vec3 low=mix(mix(dark,metal,p.r),mix(ink,metal*1.09,p.r),p.g);
    vec3 high=mix(mix(enamel*1.19,hammered*vec3(1.,.77,.64),p.r),
                  mix(hammered,metal*1.19,p.r),p.g);
    col=mix(low,high,p.b);
  }else{
    // The angular operations and swan die use one plate. Give their
    // recessed relief a warmer return and keep the dark printed counterforms.
    vec3 body=mix(enamel,hammered,.56);
    col=p.r*metal+p.g*ink+p.b*body+hollow(p.rgb)*dark;
  }
  // On the positive side a very thin, nearly white line picks up a strip
  // light. The opposite bevel is warm and the foot sits in contact shadow.
  vec2 grad=g+.20*lip;
  float slope=length(grad);
  float side=dot(grad,key)/max(.001,slope);
  float rim=sat(1.67*slope);
  float edge=pow(max(0.,side),7.)+.57*pow(max(0.,-side),12.);
  float facing=dot(g,key);
  float hot=.128+.547*sat(exposure+.22)+.28*glint;
  if(cologne)hot*=.75+.64*o.a+.41*p.b;
  float glimmer=rim*(.112+.94*edge)*hot*(.94+.16*grain);
  // The inner gold bevel is polished more finely than the flat filigree.
  if(cologne){
    float inner=sat((.373-length(q))*28.);
    float hair=light(vec2((abs(side)-.86)*4.,0.));
    glimmer+=inner*rim*hair*(.057+.33*sat(exposure+.25*left))*(1.-o.g);
    col+=.055*o.g*max(.0,side)*rim;
  }
  float occlusion=.91*cavity;
  if(cologne){
    float trench=sat((dot(neighbors(uv,.0072),vec4(.25))-h)*2.4);
    occlusion+=.29*trench;
  }
  col-=min(.65,occlusion)*col;
  col+=vec3(1.,.903,.664)*(.13*dot(lip,key)+.096*facing+.19*crown);
  col+=mix(vec3(1.,.858,.566),vec3(1.,.99,.94),sat(1.45*glimmer))*glimmer;
  col+=vec3(1.,.945,.805)*(.24*pin+.043*silver+.018*bank)*(outdoor?0.:1.);
  // A narrow neutral highlight travels along the polished inner lip.
  float innerGleam=rim*pow(abs(dot(grad,normalize(key.yx*vec2(1.,-1.))))/max(.001,slope),12.);
  col+=vec3(1.,.974,.875)*innerGleam*(.056+.36*sat(studio+.71*left+rail+bank));
  col+=.011*grain;
  gl_FragColor=vec4(clamp(col,0.,1.)*p.a,p.a);
}`;

function gpu(canvas,src,overlay){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,preserveDrawingBuffer:true,premultipliedAlpha:true});
  if(!gl)return;
  // Compile each finish family on first use and share it across all dies.
  const programs=new Map();
  function setup(source){
    const program=gl.createProgram();
    function compile(type,code){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER,vertex);compile(gl.FRAGMENT_SHADER,source);
    gl.bindAttribLocation(program,0,'pt');
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const loc={program};
    for(const k of ['style','tilt','pitch','red','overprint','deep','jade','mint','faze','teamOnly','cologne','outdoor','extraInks'])
      loc[k]=gl.getUniformLocation(program,k);
    programs.set(source,loc);
    return loc;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1, 3,-1, -1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const T=gl.TEXTURE_2D,textures=[];
  function upload(unit,canvas){
    gl.activeTexture(gl.TEXTURE0+unit);
    if(!textures[unit]){
      textures[unit]=gl.createTexture();
      gl.bindTexture(T,textures[unit]);
      gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    }
    // Antialiased overprint channels represent coverage, including on
    // transparent pixels. The main plate carries a separate die-cut alpha.
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,unit===1);
    gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  }
  let u,plateArt,teamOnly;
  return {
    lost:()=>gl.isContextLost(),
    update(art,id){
      plateArt=art;teamOnly=art.cologne&&art.teamFor(id).teamOnly;
      const source=art.fragment || (art.cologne?window.cologneFragment:fragment);
      u=programs.get(source)||setup(source);
      gl.useProgram(u.program);
      gl.viewport(0,0,canvas.width,canvas.height);
      upload(0,src);
      if(art.cologne){
        upload(1,overlay);
        gl.uniform1i(u.overprint,1);
        gl.uniform1f(u.pitch,Math.max(.0014,.86/canvas.width));
        const club=art.teamFor(id);
        gl.uniform1i(u.faze,club.faze?1:0);
        gl.uniform1i(u.teamOnly,club.teamOnly?1:0);
        club.tints.forEach((v,i)=>gl.uniform3fv([u.deep,u.jade,u.mint][i],v));
      }else{
        gl.uniform1f(u.pitch,1.45/1000);
        gl.uniform1i(u.red,art.red?1:0);
      }
    },
    draw(t,x,y,outdoor){
      const program=t===3?(programs.get(goldFragment)||setup(goldFragment)):u;
      gl.useProgram(program.program);
      if(t===3){
        gl.uniform1i(program.overprint,plateArt.cologne?1:0);
        gl.uniform1i(program.cologne,plateArt.cologne?1:0);
        gl.uniform1i(program.teamOnly,teamOnly?1:0);
        gl.uniform1i(program.extraInks,plateArt.extraInks?1:0);
        gl.uniform1i(program.outdoor,outdoor?1:0);
        gl.uniform1f(program.pitch,Math.max(.00112,.84/canvas.width));
      }else gl.uniform1i(program.style,t);
      gl.uniform2f(program.tilt,Math.sin(y*.0174533),Math.sin(x*.0174533));
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  };
}
// Gold on the single-plate dies (operations and campus). Cache the die
// and its normal map. Only the small lighting table changes as it turns.
function goldCanvas(ctx,src,extraInks){
  const w=src.width,n=w*w;
  const p=src.getContext('2d').getImageData(0,0,w,w).data;
  const frame=ctx.createImageData(w,w),pixels=frame.data;
  const h=new Uint8Array(n),normal=new Uint8Array(n),tex=new Int8Array(n);
  const stride=Math.max(1,Math.round(.0012*w)),shading=new Int16Array(256);
  const table=new Float32Array(128*128*24),clamp=x=>Math.max(0,Math.min(1,x));
  for(let k=0,i=0;k<n;k++,i+=4){
    if(!p[i+3]||(extraInks&&p[i+3]===1))continue;
    const r=p[i]/255,g=p[i+1]/255,b=p[i+2]/255;
    const z=extraInks ? .10+.49*r+.92*g+.13*b-.65*g*Math.max(r,b):.13+.50*r+.94*g+.16*b;
    h[k]=Math.min(255,z*p[i+3]*.88);
    pixels[i+3]=p[i+3];
    const seed=Math.imul(k^(k>>>10),0x61c88647)>>>0;
    const cell=Math.floor(((k%w)*.91+.31*(k/w))*140/w)+(Math.floor(k*140/n)*149);
    tex[k]=((seed>>>28)-7)*.38+((Math.imul(cell^(cell>>>4),0x2ab1766d)>>>28)-7)*(.75*b+.24);
  }
  const axis=(k,d)=>Math.round(7*clamp(.5+((h[k+d]||0)-(h[k-d]||0))/460)*2);
  for(let k=0;k<n;k++)if(h[k])normal[k]=axis(k,stride)+16*axis(k,w*stride);
  return (rx,ry,outdoor)=>{
    const vx=Math.sin(ry*Math.PI/180),vy=-Math.sin(rx*Math.PI/180);
    const theta=Math.atan2(.86-.84*vy,.78-.97*vx),lx=Math.cos(theta),ly=Math.sin(theta);
    for(let k=0;k<256;k++){
      const x=(k&15)-7,y=(k>>4)-7,d=Math.hypot(x,y);
      const side=(x*lx+y*ly)/(d||1);
      shading[k]=clamp(d*.27)*(17*side+96*Math.max(0,side)**6+52*Math.max(0,-side)**10-9);
    }
    const mix=(k,a,b,t)=>{for(let j=0;j<3;j++){
      const s=(2-j)*8,v=a>>s&255;table[k+j]=v+((b>>s&255)-v)*clamp(t);
    }};
    for(let i=0;i<16384;i++){
      const x=vx+((i&127)/127-.5)*.31,y=vy+((i>>7)/127-.5)*.295,k=i*24;
      const sun=Math.exp(-13*(x+.255)**2-12*(y-.131)**2);
      const sky=outdoor?clamp((y-.13)*5):Math.exp(-25*(x+.36)**2-30*(y+.014)**2)+Math.exp(-26*x*x-53*(y-.48)**2);
      const lamp=Math.exp(-27*(x+.21)**2-35*(y+.21)**2);
      const f=outdoor ? .38-.25*y+.1*sun:.19+.70*sun+.35*lamp+.15*y-.1*x+.48*Math.exp(-16*(x-.54)**2-26*(y+.25)**2);
      const bright=outdoor ? .38-.20*y:.18+.68*sun+.65*lamp+.14*f;
      mix(k, outdoor?0x35261d:0x0f0e12,0x414d64,sky*.66+f*.17);
      mix(k+3,0x432e14,0xffda84,f);
      mix(k+6,0x89732f,0xfff294,bright);
      mix(k+9,0x6b4722,0xffe697,f+.14);
      mix(k+12,extraInks?0x15141a:0x392619,extraInks?0x657391:0xa47d49,extraInks?sky*.68+f*.29:f);
      mix(k+15,0x452309,0xbc6632,f);
      mix(k+18,0x452d13,0xe1aa53,f);
      mix(k+21,0x806036,0xffef9b,f);
    }
    for(let y=0,k=0,i=0;y<w;y++)for(let x=0;x<w;x++,k++,i+=4){
      if(!pixels[i+3])continue;
      const pos=24*((y*128/w|0)*128+(x*128/w|0));
      const r=p[i]/255,g=p[i+1]/255,b=p[i+2]/255;
      const light=shading[normal[k]]+tex[k];
      for(let c=0;c<3;c++){
        const a=pos+c;
        const lo=(1-r)*table[a]+r*table[a+3];
        const color=extraInks?(1-b)*((1-g)*lo+g*((1-r)*table[a+6]+r*table[a+9]))
          +b*((1-g)*((1-r)*table[a+12]+r*table[a+15])+g*((1-r)*table[a+18]+r*table[a+21]))
          :lo+g*(table[a+6]-table[a])+b*(table[a+12]-table[a]);
        pixels[i+c]=color+light*(1-c*.09);
      }
    }
    ctx.putImageData(frame,0,0);
  };
}

// Canvas fallback for devices where GPU acceleration is disabled.
function cpu(canvas,src,overlay){
  const ctx=canvas.getContext('2d');
  let masks=[];
  function layer(){
    const c=document.createElement('canvas');
    c.width=c.height=src.width;
    return c.getContext('2d');
  }
  let work,flakes,isRed,drawCustom,palettes,drawGold,plateArt;
  return {
    update(art,id){
      drawGold=null;plateArt=art;
      isRed=art.red;
      palettes=art.palettes;
      if(art.fallback||art.cologne){
        masks=[];work=flakes=null;
        drawCustom=art.fallback?art.fallback(ctx,src):window.cologneFallback(ctx,src,overlay,art.teamFor(id));
        return;
      }
      drawCustom=null;
      const data=src.getContext('2d').getImageData(0,0,src.width,src.width);
      masks=[0,1,2,-1].map(k=>{
        const g=layer(),v=data.data,d=g.createImageData(src.width,src.width);
        for(let i=0;i<v.length;i+=4)d.data[i+3]=k<0?v[i+3]:v[i+k]*v[i+3]/255;
        g.putImageData(d,0,0);
        return g.canvas;
      });
      work=layer();
      flakes=layer();flakes.fillStyle='#fff';
      let seed=331;
      const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
      for(let i=0;i<18600;i++){
        const a=rand()**3,z=(.65+2.7*a)*src.width/1000;
        flakes.globalAlpha=a*.72;
        flakes.fillRect(rand()*src.width,rand()*src.height,z,z);
      }
    },
    draw(t,x,y,outdoor){
      if(t===3&&!plateArt.cologne){
        drawGold??=goldCanvas(ctx,src,plateArt.extraInks);
        return drawGold(x,y,outdoor);
      }
      if(drawCustom)return drawCustom(t,x,y,outdoor);
      const w=canvas.width;
      ctx.clearRect(0,0,w,w);
      const shift=Math.sin((x+y)*.024)*.35;
      const gradient=colors=>{
        const g=ctx.createLinearGradient(w*shift,0,w*(.83+shift),w*.63);
        colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
        return g;
      };
      const metal=[['#1653f5','#5579ff'],['#728cff','#f1ffff','#5270fa','#caffff'],['#ff5273','#ffc760','#4dffd9','#40aaff','#bd82ff','#fc58ab']][t];
      const colors=[metal,t===2?['#fedaff','#84ffda','#b0e2ff']:['white','white'],t===0?['#ffee19','#ffcb00']:t===1?['#4670ff','#a2eeff']:['#12141d','#526070','#1a1a24'],['#080b18','#101523']];
      if(isRed){
        colors[0]=[['#ff1509','#e71423'],['#b31535','#fc7a59','#db1523','#ffd5b7'],['#446bff','#f15dfa','#ff2949','#ffb544','#eeff5a','#34fff0']][t];
        colors[1]=t===2?['#93ffee','#fff9bf','#ffbcfc']:['#fff','#fff'];
        colors[2]=t===0?['#ffe4d3','#f6f5f1']:t===1?['#ed1754','#ffceb0']:['#20111b','#824238','#32172d'];
        colors[3]=['#13090b','#251018'];
      }
      // An edition may replace the four gradient ramps (foil, pen, enamel, base).
      const ramps=palettes?.[t] || colors;
      for(const k of [3,2,0,1]){
        work.globalCompositeOperation='copy';work.drawImage(masks[k],0,0);
        work.globalCompositeOperation='source-in';work.fillStyle=gradient(ramps[k]);work.fillRect(0,0,w,w);
        ctx.drawImage(work.canvas,0,0);
      }
      ctx.globalCompositeOperation='source-atop';
      if(t===1)ctx.drawImage(flakes.canvas,0,0);
      ctx.fillStyle=gradient(['#ffffff00','#ffffff00',t?'#ffffff4f':'#ffffff0a','#ffffff00','#ffffff00','#ffffff00']);
      ctx.fillRect(0,0,w,w);ctx.globalCompositeOperation='source-over';
    }
  };
}
window.StickerRenderer=class {
  constructor(canvas){
    this.canvas=canvas;
    this.source=document.createElement('canvas');
    this.overlay=document.createElement('canvas');
    this.engine=gpu(canvas,this.source,this.overlay)||cpu(canvas,this.source,this.overlay);
    this.id=-1;
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{
      this.engine=gpu(canvas,this.source,this.overlay);this.engine.update(this.art||window.StickerArt,Math.max(0,this.id));
      if(this.latest)this.engine.draw(...this.latest);
    });
  }
  render(size,id,tier,x=0,y=0,scale=1,art=window.StickerArt,outdoor=false,offset){
    // Copy the values, since a drag can reuse and mutate the same offset object.
    const move=offset && !(art.cologne && art.teamFor(id).teamOnly);
    const dx=move && Number.isFinite(offset.x)?offset.x:0;
    const dy=move && Number.isFinite(offset.y)?offset.y:0;
    const rotation=move && Number.isFinite(offset.rotation)?offset.rotation:0;
    if(this.id!==id || this.canvas.width!==size || this.art!==art || this.scale!==scale ||
       this.offsetX!==dx || this.offsetY!==dy || this.rotation!==rotation){
      if(this.canvas.width!==size)this.canvas.width=this.canvas.height=size;
      if(this.source.width!==size)this.source.width=this.source.height=size;
      if(art.cologne && this.overlay.width!==size)this.overlay.width=this.overlay.height=size;
      let shift;
      if(rotation){
        const {cx,cy}=StickerPrint.geometry(art,id,{scale}),origin=art.cologne?500:0;
        shift={x:dx,y:dy,rotation,cx:cx-origin,cy:cy-origin};
      }else if(dx||dy)shift={x:dx,y:dy};
      art.plate(this.source,id,scale,this.overlay,shift);
      this.engine.update(art,id);
      this.id=id;
      this.scale=scale;
      this.offsetX=dx;
      this.offsetY=dy;
      this.rotation=rotation;
      this.art=art;
    }
    this.latest=[tier,x,y,outdoor];this.engine.draw(...this.latest);
    return this.canvas;
  }
};
})();
