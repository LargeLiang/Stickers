// The light on the enamel, machined edge and pen follows three different axes.
window.jluFinish={
  palettes:[
    [['#bde7ff','#fff','#bfeeff'],['#fff','#fcffff'],['#163cb8','#2169e1','#1842c3'],['#061338','#061635']],
    [['#91ccff','#fff','#9dd6ff','#f3fdff'],['#fff','#e2fbff'],['#4745ab','#44b4ff','#5a51d8'],['#111333','#121948']],
    [['#83ffc4','#3eeaff','#a69aff','#ff80da','#ffe878'],['#ffd9a2','#88ffff','#ffacf3'],['#085970','#3438ba','#972984','#15617c'],['#090a26','#0f142b']]
  ],
  fragment:`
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
float bell(float x,float w){return exp(-x*x/(w*w));}
vec3 rainbow(float x){
  vec3 wave=.5+.5*cos(6.283185*(x-vec3(0.,.3333,.6666)));
  return .055+1.035*pow(wave,vec3(.915));
}
float flakes(vec2 p,vec2 t){
  vec2 id=floor(p);
  float seed=rand(id);
  float flash=bell(sin(175.4*seed+t.x*4.7-t.y*3.3),.21);
  float d=length(fract(p)-.5);
  return flash*(1.-smoothstep(.04,.53,d))*step(.45,seed);
}
float heightAt(vec2 at){
  vec4 p=texture2D(plate,at);
  return dot(p.rgb,vec3(.65,1.,.27))*p.a;
}
void main(){
  vec4 p=texture2D(plate,uv);
  if(p.a<.002){gl_FragColor=vec4(0.);return;}
  vec2 q=uv-.5,t=tilt;
  float grain=rand(floor(uv*1810.))-.5;
  float facet=atan(q.x+.00001,-q.y-.078);
  float h=dot(q,vec2(.80,-.51))+.84*t.x+.57*t.y;
  float a=dot(q,vec2(.84,.69))+.76*t.x-.62*t.y;
  float f=.46+.31*cos(10.*a+1.5)+.09*sin(19.*a+.45);
  float lamp=bell(h-.235,.122)+.62*bell(h+.285,.082);
  float hot=bell(h-.245,.019)+.64*bell(h-.18,.009)+.68*bell(h+.32,.014);
  float gloss=bell(a+.113,.035)+.51*bell(a-.344,.056);
  float glow=bell(length(q-vec2(.21,-.22)+vec2(.86,-.72)*t),.129);
  float ripple=sin(25.*q.y+8.*q.x+4.*t.x);
  float depth=1.-smoothstep(.06,.39,length(q-vec2(0,-.07)));
  vec3 metal,pen,blue,lacquer,reflection;
  float noise;
  if(style==0){
    // Opaque screen print on satin blue.
    metal=mix(vec3(.65,.867,1.),vec3(.975,1.,1.),.52+.40*f);
    if(uv.y<.212||uv.y>.675)metal=vec3(.972,.995,1.);
    pen=vec3(.998,.998,1.);
    blue=mix(vec3(.055,.181,.697),vec3(.07,.412,.952),.13+.46*f+.31*depth);
    lacquer=vec3(.017,.052,.165);
    reflection=vec3(.038*lamp+.014*hot);
    noise=.027;
  }else if(style==1){
    float grit=rand(floor(uv*404.));
    float chips=rand(floor(uv*215.));
    float flash=flakes(uv*142.,t)+.85*flakes(uv*257.,-t.yx);
    vec3 ice=vec3(.61,.94,1.);
    float v=.23*f+.20*grit+.22*chips+.32*lamp+.15*gloss;
    metal=mix(vec3(.395,.62,.985),vec3(.93,1.,1.),.16+v)+.21*flash;
    blue=mix(vec3(.201,.123,.62),vec3(.17,.676,1.),.25+.46*cos(9.*a-.6)+.28*grit);
    blue+=vec3(.1,.18,.28)*(v+.21*chips)+flash*1.68*ice;
    lacquer=vec3(.026,.037,.145)+vec3(.08,.14,.253)*grit*grit;
    lacquer+=.246*flash*ice+.045*v;
    if(uv.y>.674)lacquer*=.49;
    pen=vec3(.9,.985,1.)+.15*lamp;
    reflection=ice*(.14*lamp+.24*hot+.08*gloss);
    noise=.114;
  }else{
    // Long diffraction bands wrap around the raised wing tips. The ink
    // crosses these bands in the opposite direction and stays light.
    float phase=.665+.79*q.x+.24*q.y+.64*t.x-.52*t.y+.026*ripple;
    float ray=sin(facet*10.+3.*t.y)*.5;
    if(uv.y<.665)phase+=.066*ray;
    vec3 foil=rainbow(phase);
    vec3 echo=rainbow(.46-.91*q.x+.29*q.y+.56*t.x-.51*t.y);
    metal=mix(foil,vec3(1.),.156+.21*lamp+.12*gloss);
    metal+=.04*vec3(.3,.65,1.)+.019*sin(1550.*h);
    pen=mix(echo,vec3(1.),.38+.14*f+.15*lamp);
    blue=mix(vec3(.02,.134,.49),vec3(.029,.421,.622),f)+.38*foil;
    blue+=.116*rainbow(phase+.29)+.12*lamp;
    lacquer=vec3(.012,.026,.068)+.061*foil;
    reflection=(.19*lamp+.42*hot+.11*gloss)*mix(foil,vec3(1.),.61);
    noise=.052;
  }
  vec2 px=vec2(pitch,0.);
  vec2 normal=vec2(heightAt(uv+px)-heightAt(uv-px),heightAt(uv+px.yx)-heightAt(uv-px.yx));
  float bevel=dot(normal,normalize(vec2(.69,.82)+vec2(-.52,.52)*t));
  float rest=max(0.,1.-p.r-p.g-p.b);
  vec3 color=metal*p.r+pen*p.g+blue*p.b+lacquer*rest;
  float shine=(uv.y>.672?.6:1.)*(.16+.84*(1.-rest));
  color+=reflection*shine+noise*grain*(1.-.68*p.g);
  color+=glow*(style==0?.024:.225)*shine;
  color+=vec3(bevel)*(style==0?.085:.379);
  gl_FragColor=vec4(clamp(color,0.,1.)*p.a,p.a);
}`
};
