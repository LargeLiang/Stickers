// Two-plate finish for the Cologne roundel. Positions are in sticker space,
// so the pen spectrum and the cuts do not move when the autograph changes.
window.cologneFragment=`
precision highp float;
uniform vec2 tilt;
uniform float pitch;
uniform int style;
uniform bool faze, teamOnly;
uniform vec3 deep, jade, mint;
uniform sampler2D plate, overprint;
varying vec2 uv;

float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float cloud(vec2 xy){
  vec2 id=floor(xy), f=fract(xy);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(id),hash(id+vec2(1,0)),f.x),
             mix(hash(id+vec2(0,1)),hash(id+vec2(1,1)),f.x),f.y)-.5;
}
float lobe(vec2 d){return exp(-dot(d,d));}
float mask(vec4 p){return max(0.,1.-p.r-p.g-p.b);}
float relief(vec2 v){
  vec4 p=texture2D(plate,v),o=texture2D(overprint,v);
  float h=(.64*mask(p)+.09*p.b)*p.a;
  return h*(1.-o.a)+.57*o.a-.54*o.r+.52*o.g+.14*o.b;
}
// The printed autograph's broad spectrum has a dim violet return between
// magenta and blue. The smaller diffractive details use a separate palette.
vec3 pen(float x){
  x=mod(x,1.28);
  vec3 c=mix(vec3(.99,.12,.25),vec3(1.,.77,.85),smoothstep(0.,.127,x));
  c=mix(c,vec3(.95,.20,.78),smoothstep(.128,.26,x));
  c=mix(c,vec3(.32,.26,.34),smoothstep(.26,.337,x));
  c=mix(c,vec3(.035,.35,.80),smoothstep(.337,.439,x));
  c=mix(c,vec3(.0,.66,.90),smoothstep(.439,.526,x));
  c=mix(c,vec3(.005,.70,.08),smoothstep(.526,.632,x));
  c=mix(c,vec3(.55,.97,.025),smoothstep(.664,.872,x));
  c=mix(c,vec3(1.,.84,.04),smoothstep(.872,.994,x));
  c=mix(c,vec3(1.,.41,.01),smoothstep(.994,1.12,x));
  return mix(c,vec3(.99,.12,.25),smoothstep(1.12,1.28,x));
}
vec3 dichroic(float phase){
  float f=.5+.5*cos(6.28318*phase);
  vec3 green=mix(vec3(.0,.38,.095),jade,smoothstep(.06,.55,f));
  return mix(green,vec3(.19,.95,.92),smoothstep(.50,1.,f));
}
vec3 rubyFilm(float phase){
  float f=.5+.5*cos(6.28318*phase);
  vec3 c=mix(vec3(.96,.076,.43),jade,smoothstep(.01,.53,f));
  return mix(c,vec3(1.,.58,.105),smoothstep(.48,.99,f));
}
void main(){
  vec4 p=texture2D(plate,uv);
  if(p.a<.002){gl_FragColor=vec4(0.);return;}
  vec4 o=texture2D(overprint,uv);
  float joint=max(0.,o.a-o.r-o.g-o.b);
  vec2 q=uv-.5,t=tilt;
  float r=length(q);
  float sector=atan(q.x+.00001,-q.y)*1.9098593;
  float chord=fract(sector+.5)-.5;
  float arc=floor(sector+.5);
  float d=length(vec2(chord*.211,r-.407));
  float bloom=1.-smoothstep(.049,.055,d);
  float seed=hash(vec2(abs(arc),arc*.73));
  float pane=hash(vec2(floor(sector*4.),floor(r*26.)))-.5;
  // The pale nested points under the enamel are printed into the glass.
  float peak=abs(fract(sector*4.)-.5);
  float arch=r+peak*.032;
  float lancet=(1.-smoothstep(.339,.341,arch))*.56+
               (1.-smoothstep(.299,.301,arch))*.44;
  float block=(1.-smoothstep(.39,.41,peak))*(1.-smoothstep(.331,.333,arch));
  float radial=smoothstep(.13,.23,r)*(1.-smoothstep(.33,.356,r));
  float inlay=radial*(.075*lancet+.066*block+.068*pane-.062);
  float grain=hash(floor(uv*1733.))-.5;
  float frost=cloud(uv*54.)+.56*cloud(uv*131.);
  float ripples=cloud(vec2(uv.x*77.,uv.y*240.)+2.5*frost);
  float textureValue=.025*frost+.012*ripples+.014*grain;
  // A local slope across each cut follows the illumination as the print tilts.
  vec2 dx=vec2(pitch,0.),dy=dx.yx;
  vec4 neighbors=vec4(relief(uv+dx),relief(uv-dx),relief(uv+dy),relief(uv-dy));
  vec2 slope=neighbors.xz-neighbors.yw;
  float h=relief(uv);
  float laplace=h-dot(neighbors,vec4(.25));
  float edge=length(slope);
  vec2 key=normalize(vec2(.65,.82)+vec2(.80,-.67)*t);
  float facing=dot(slope,key);
  // A broad shoulder around the emboss and a narrow glint at its lip.
  // Sampling along the light keeps the shadow on the far side of each cut.
  vec2 reach=key*(.0026+pitch);
  float farSide=relief(uv+reach),nearSide=relief(uv-reach);
  float shoulder=(farSide-nearSide)*.56+.44*facing;
  float shade=max(0.,nearSide-h)+.45*max(0.,farSide-h);
  float movement=dot(t,t);
  float diffuse=.978-.14*movement+.052*t.y-.022*t.x;
  vec3 lightColor=mix(vec3(1.),vec3(.82,.91,1.07),smoothstep(.08,.75,-t.y));
  vec2 env=q+vec2(1.11*t.x,.99*t.y);
  float glint=lobe((env+vec2(.39,.58))*vec2(5.4,4.2));
  float lamp=lobe((env-vec2(.21,-.15))*vec2(3.7,4.3));
  vec3 frame,windowPane,petals,crest,trim,caption,writing,border;
  vec3 highlight=vec3(0.);
  if(style==0 || style==2){
    float glow=1.-smoothstep(.02,.54,length(q+vec2(0.,.175)));
    float upper=1.-smoothstep(-.23,.36,q.y);
    float low=smoothstep(.025,.383,q.y);
    float v=clamp(.15+.43*upper+.265*glow+.048*(seed-.5),0.,1.);
    if(faze){
      // Pale opal behind the monogram. The lower panes deepen to ruby red.
      windowPane=mix(deep,jade,smoothstep(.08,.48,v));
      windowPane=mix(windowPane,mint,smoothstep(.255,.69,v));
      windowPane=mix(windowPane,vec3(1.,.967,.93),.9*smoothstep(.53,.824,v));
      windowPane+=vec3(.29,.86,.93)*inlay+textureValue+.072*(seed-.5);
      frame=vec3(.173,.157,.18)+.059*upper;
      trim=vec3(.158,.095,.13)+.035*upper;
      border=vec3(.145,.132,.158);
      crest=mix(vec3(.68,.012,.095),vec3(.963,.045,.167),.14+.86*upper);
      crest+=vec3(.075,.097,.040)*glow+.051*frost+.018*ripples+.022*pane;
      if(style==0){
        vec3 boss=mix(vec3(.58,.051,.148),vec3(1.,.846,.874),upper);
        windowPane=mix(windowPane,boss,bloom*.72);
        petals=mix(windowPane,vec3(1.,.989,.968),.21+.59*upper);
        caption=mix(vec3(.93,.915,.892),mix(jade,mint,.38+.28*(1.-low)),step(.084,q.x));
        writing=vec3(.97,.953,.947);
      }else{
        float drift=-.75*t.x+.58*t.y+.38*movement;
        float angle=1.76*q.x+.83*q.y+drift;
        float cell=hash(vec2(floor(sector*6.),floor(arch*37.)));
        float flash=.5+.5*cos(6.28318*(angle+.26*cell));
        float rim=smoothstep(.235,.465,r);
        vec3 film=rubyFilm(angle+.20*cell);
        windowPane=mix(windowPane,film,.8*rim*(.93-.34*low));
        windowPane+=.051*flash*radial+inlay*vec3(.32,.22,.35);
        float f=angle+.14*arc+.32*seed;
        vec3 petal=rubyFilm(f);
        vec3 disc=mix(vec3(1.,.50,.34),mint,smoothstep(.027,.043,d));
        disc=mix(disc,petal,smoothstep(.042,.053,d));
        windowPane=mix(windowPane,disc,bloom);
        petals=petal*vec3(.95,.65,.69)+.021*flash;
        float center=bloom*(1.-smoothstep(.021,.024,d));
        windowPane=mix(windowPane,mix(petal,vec3(1.,.85,.44),1.-smoothstep(.008,.012,d)),center);
        petals=mix(petals,vec3(1.,.61,.19),center);
        caption=mix(rubyFilm(3.76*q.x-.56+.44*q.y+.14*cell+.84*t.y-.91*t.x),mint,.19*flash)+.054*cell+.046;
        if(teamOnly){
          // The clean team print has its own much wider red-to-gold film.
          float facet=cloud((q.xy+q.yx*.14)*9.)+.23*ripples;
          float sweep=cos(6.28318*(.82*q.x-.64*q.y+.14+drift+.084*facet));
          float heat=clamp(.50+.50*sweep+.081*frost+.029*ripples,0.,1.);
          crest=mix(jade,vec3(1.,.303,.007),smoothstep(.07,.43,heat));
          crest=mix(crest,vec3(1.,.836,.031),smoothstep(.41,.87,heat));
          crest+=.057*facet+.041*frost+.033*ripples;
          trim=mix(frame,vec3(.526,.151,.073),.28*heat);
        }
      }
    }else{
      windowPane=mix(deep*.98,jade*1.05,smoothstep(.02,.376,v));
      windowPane=mix(windowPane,mint,smoothstep(.30,.93,v));
      windowPane=mix(windowPane,vec3(.91,.95,.94),.15*upper+.21*glow);
      windowPane+=vec3(.97,.46,.64)*inlay;
      windowPane+=vec3(.016,.043,.009)*(seed-.5)+textureValue;
      crest=mix(vec3(.32,.73,.604),vec3(.856,.900,.892),1.-smoothstep(-.036,.334,q.y));
      crest+=.024*frost+.010*glow+.008*pane;
      frame=vec3(.236,.231,.24)+.020*upper;
      trim=mix(vec3(.22,.235,.23),crest*.91,.19+.62*glow-.25*smoothstep(.214,.342,r));
      border=vec3(.211,.19,.202);
      if(style==0){
        vec3 boss=mix(vec3(.105,.53,.23),vec3(.84,.934,.93),smoothstep(-.248,.2,-q.y));
        windowPane=mix(windowPane,boss,bloom*.82);
        petals=mix(windowPane,vec3(.97,.966,.977),.22+.64*upper);
        caption=mix(vec3(.875,.875,.855),mix(vec3(.26,.71,.53),mint,.43+.35*(1.-low)),step(.084,q.x));
        writing=vec3(.942,.925,.927);
      }else{
        float angle=1.76*q.x+.83*q.y-.75*t.x+.58*t.y+.38*movement;
        float cell=hash(vec2(floor(sector*6.),floor(arch*37.)));
        float flash=.5+.5*cos(6.28318*(angle+.26*cell));
        vec3 foil=mix(vec3(.018,.85,.759),dichroic(angle+.20*cell),.20+.46*length(t));
        float rim=smoothstep(.24,.43,r);
        windowPane=mix(windowPane,foil,(.19*rim+.66*smoothstep(.376,.426,r))*(1.-.76*low));
        windowPane+=.045*flash*radial+inlay*vec3(.33,.20,.32);
        // Flower centers and lobes exchange light, while the trefoils stay cyan.
        float f=angle+.14*arc+.32*seed;
        float turn=min(1.,1.65*length(t));
        vec3 petal=mix(vec3(.048,.723,.557),dichroic(f),.088+.85*turn);
        vec3 disc=mix(vec3(.38,.885,.814),mint,.52*smoothstep(.027,.043,d));
        disc=mix(disc,vec3(.08,.82,.71),smoothstep(.042,.052,d));
        windowPane=mix(windowPane,mix(disc,petal,.37*turn),bloom);
        petals=petal+vec3(.47,.12,.0)*smoothstep(.56,1.,sin(6.28318*(f+.54*t.y)))*turn;
        float center=bloom*(1.-smoothstep(.021,.024,d));
        windowPane=mix(windowPane,mix(vec3(.0,.825,.809),mint,1.-smoothstep(.008,.012,d)),center);
        petals=mix(petals,vec3(.01,.79,.708),center*.86);
        vec3 typeFilm=dichroic(3.76*q.x-.56+.44*q.y+.14*cell+.84*t.y-.91*t.x);
        caption=mix(typeFilm,mint,.18*flash)+.069*cell+.028;
        crest+=.013*foil;
      }
    }
    if(style==2){
      float offset=.64*t.x-.43*t.y-.53*movement;
      writing=pen(uv.x+offset+.044*q.y+q.y*(.26*t.x-.16*t.y));
    }
    float varnish=.024*lamp+.074*glint;
    highlight=vec3(varnish+.097*facing+.085*shoulder+.042*laplace-.105*shade+.016*grain);
    highlight+=.145*pow(clamp(facing*1.47,0.,1.),5.)*min(1.,1.8*r);
    if(style==2)highlight+=vec3(.26)*min(o.b,o.g)*2.;
  }else{
    // A broad sky reflection rolls across the dark panes. Slim polished
    // edges and the ink see a different part of the same environment.
    float sky=smoothstep(.06,.59,-t.y);
    float warm=smoothstep(.13,.69,-t.x+.28*t.y);
    vec2 a=env+vec2(.016*ripples,.021*frost);
    float horizon=lobe((a-vec2(.148,.43))*vec2(2.2,5.6));
    float bounce=lobe((a-vec2(.54,.015))*vec2(3.3,2.5));
    float panel=lobe((a+vec2(.05,.30))*vec2(2.25,4.9));
    float reflection=.51*glint+.38*horizon+.15*bounce+.08*panel;
    float power=clamp(.41+.53*t.y-.39*t.x+.23*panel-.13*q.x-.26*movement,0.,1.);
    float buff=clamp(.275+.69*power+.11*panel+.62*glint+.26*horizon-.33*q.x,0.,1.);
    vec3 silver=mix(vec3(.11,.12,.158),vec3(.59,.57,.577),buff);
    float lit=clamp(.80+.20*power-.30*movement+.24*t.y+.09*lamp+.45*glint,.26,1.);
    border=mix(silver,vec3(.61,.59,.59),.23+.15*power);
    {
      frame=mix(vec3(.12,.125,.169),silver,.54)+.045*glint;
      trim=mix(frame,silver,.4);
      if(faze){
        float light=.17*power+.18*panel+.34*reflection+.099*seed+.085*frost+.029*ripples;
        windowPane=mix(vec3(.095,.015,.044),deep,light+.17+.17*q.y);
        windowPane=mix(windowPane,vec3(.89,.09,.18),.65*reflection+.083*panel);
        windowPane+=vec3(.58,.18,.14)*(.32*inlay+.14*bounce)+textureValue;
        windowPane=mix(windowPane,vec3(.70,.176,.27),.53*sky);
        if(teamOnly){
          windowPane=windowPane*.61+vec3(.029,.021,.026);
          border=mix(vec3(.46,.439,.453),vec3(.98,.945,.92),.52*buff+.18*panel+.16*sky);
          trim=mix(frame,vec3(.23,.015,.03),.48);
        }
        vec3 candy=mix(vec3(.39,.003,.071),jade,.46*power+.21*panel+.17+reflection);
        crest=candy+vec3(.62,.27,.19)*reflection+.064*ripples+.028*frost;
        crest+=vec3(.081,.023,.04)*(teamOnly?1.:.2);
        petals=windowPane*.76+.02;
        caption=mix(windowPane,vec3(.988,.16,.24),.32)+.042*buff;
      }else{
        float intensity=clamp(.12+.25*power+.17*q.x+.26*q.y+.075*seed+.064*frost+.055*ripples+.023*pane,0.,1.);
        windowPane=mix(deep*.39,jade,intensity);
        windowPane+=vec3(.0,.055,.10)*(.36+.54*q.y+.24*panel)+.44*inlay;
        windowPane+=vec3(.15,.83,.91)*(reflection+.085*bounce);
        windowPane=mix(windowPane,vec3(.018,.76,.71)+textureValue,.59*sky);
        vec3 forest=mix(deep*.38,vec3(.068,.30,.268),.44+.38*power+.15*panel);
        crest=mix(forest,windowPane,.41)+vec3(.028,.015,.055);
        crest+=.043*ripples+.072*reflection;
        petals=windowPane*(.79+.069*seed)+.020;
        caption=mix(windowPane,vec3(.07,.81,.725),.29)+.036*buff;
      }
      writing=mix(vec3(.28,.29,.325),vec3(1.,.973,.934),lit);
    }
    // The edge lobe follows the two-dimensional gradient of the stamped
    // heights, including the hairlines across the crest and autograph.
    float polished=clamp(edge*1.75,0.,1.);
    float side=facing/max(.001,edge);
    float rim=.139+.63*pow(max(0.,side),3.)+.403*pow(max(0.,-side),5.);
    vec3 gleam=vec3(.98,1.,1.);
    highlight=gleam*polished*(rim*(.50+.78*power)-.15)+.017*grain+.13*laplace;
    highlight+=.16*shoulder-.13*shade+.045*abs(shoulder);
    highlight+=glint*vec3(.41,.385,.31)+.033*lamp;
    highlight+=vec3(.03,.02,.012)*frost;
    lightColor=mix(lightColor,vec3(1.10,.9,.74),.54*warm);
  }
  vec3 base=p.r*windowPane+p.g*petals+p.b*crest+mask(p)*frame;
  vec3 col=base*(1.-o.a)+joint*trim+o.r*caption+o.g*writing+o.b*border;
  col=col*diffuse*lightColor+highlight;
  gl_FragColor=vec4(clamp(col,0.,1.)*p.a,p.a);
}`;
