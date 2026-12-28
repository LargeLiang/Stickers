// L4rGE, a single pen movement. Each cubic has two control points, an end
// point and nib radii for the middle and end of the movement.
(() => {
  const start=[2,297,.42];
  const curves=[
    // L: fine approach and a long, pressed return.
    [88,230,247,62,284,60,2.9,4.1],
    [311,74,28,266,53,261,6.6,4.3],
    [106,243,196,206,246,202,3.9,2.6],
    // 4: lead into the descender first, fold up and cross through it.
    [284,195,147,314,164,313,3.9,3.6],
    [198,298,380,78,425,54,5.2,3.2],
    [425,59,242,139,181,201,5,4.4],
    [155,226,431,130,481,122,3.2,3.5],
    // Lowercase r, keeping its shoulder low and loose.
    [492,123,386,205,383,221,5.8,3.6],
    [420,199,492,113,535,101,3.2,3.7],
    [548,98,491,150,545,122,4.5,2.6],
    // G: a shallow counter, then the fastest downward sweep.
    [585,95,755,52,731,31,2.9,3.9],
    [709,2,432,218,512,204,6,4.4],
    [591,186,708,82,693,88,3.2,3.9],
    [667,93,591,115,573,136,4.8,3.6],
    [559,152,672,99,691,90,2.6,3.3],
    [678,114,453,321,480,327,6.1,3.3],
    [502,330,724,74,811,41,3,3.8],
    // E and the back-swept exit, all without a pen lift.
    [868,20,968,1,963,17,3.8,3.5],
    [958,28,846,41,816,40,4.3,3.5],
    [793,44,704,136,721,136,5.5,3.5],
    [743,131,871,71,857,68,3.1,3.6],
    [835,66,643,203,660,208,5.6,4.1],
    [743,196,953,112,1037,113,3.1,3.4],
    [1060,124,568,221,273,319,4.1,.36]
  ];
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const mix=(a,b,t)=>a+(b-a)*t;
  // Sample along arc length so slow reversals stay round at any resolution.
  const samples=[start];
  for(const [u,v,j,k,x,y,mid,r] of curves){
    const [a,b,pressure]=samples.at(-1);
    const count=Math.ceil((Math.hypot(u-a,v-b)+Math.hypot(j-u,k-v)+Math.hypot(x-j,y-k))*2);
    let length=0,last=[a,b];
    const row=[];
    for(let i=1;i<=count;i++){
      const t=i/count,s=1-t;
      const p=[s**3*a+3*s*t*(s*u+t*j)+t**3*x,s**3*b+3*s*t*(s*v+t*k)+t**3*y];
      length+=dist(last,p);
      row.push([...p,length]);
      last=p;
    }
    for(const [X,Y,d] of row){
      const t=d/length;
      const f=(.5-.5*Math.cos(2*Math.PI*t))**(pressure<1||r<1?.54:1);
      samples.push([X,Y,t<.5?mix(pressure,mid,f):mix(r,mid,f)]);
    }
  }
  const dots=[start];
  let rest=1.35;
  for(let i=1;i<samples.length;i++){
    const a=samples[i-1],b=samples[i],length=dist(a,b);
    while(rest<=length){
      dots.push(a.map((v,j)=>mix(v,b[j],rest/length)));
      rest+=1.35;
    }
    rest-=length;
  }
  if(dist(dots.at(-1),samples.at(-1))>.01)dots.push(samples.at(-1));

  // Two rails around one centreline. Winding fill keeps the crossovers solid.
  function rail(points){
    const out=[];
    let prior;
    for(let i=0;i<points.length;i++){
      const [x,y,r]=points[i],next=points[i+1];
      const angle=next?Math.atan2(next[1]-y,next[0]-x):prior+Math.PI;
      let turn=i?angle-prior:0;
      if(turn>Math.PI)turn-=2*Math.PI;
      if(turn< -Math.PI)turn+=2*Math.PI;
      const steps=Math.max(1,Math.ceil(turn/.19));
      for(let m=1;m<=steps;m++){
        const a=angle-turn*(1-m/steps);
        out.push([x+r*Math.sin(a),y-r*Math.cos(a)]);
      }
      prior=angle;
    }
    return out;
  }
  const hull=[...rail(dots),...rail([...dots].reverse())];
  // Remove redundant points on the long, nearly straight strokes.
  const border=[hull[0]];
  function compact(a,b){
    const [x,y]=hull[a],dx=hull[b][0]-x,dy=hull[b][1]-y;
    let pos=-1,max=.075;
    for(let i=a+1;i<b;i++){
      const X=hull[i][0]-x,Y=hull[i][1]-y;
      const t=Math.max(0,Math.min(1,(X*dx+Y*dy)/(dx*dx+dy*dy||1)));
      const error=Math.hypot(X-dx*t,Y-dy*t);
      if(error>max){pos=i;max=error}
    }
    if(pos<0)border.push(hull[b]);
    else {compact(a,pos);compact(pos,b)}
  }
  compact(0,hull.length-1);
  const axis=j=>border.map(p=>p[j]);
  const x0=Math.min(...axis(0))-2,y0=Math.min(...axis(1))-2;
  const w=Math.ceil((Math.max(...axis(0))-x0+2)*10),h=Math.ceil((Math.max(...axis(1))-y0+2)*10);
  const pair=([x,y])=>[Math.round((x-x0)*10),Math.round((y-y0)*10)];
  const points=dots.map(([x,y,r])=>[(x-x0)*10,(y-y0)*10,r*10]);
  const center='M'+pair(start).join(' ')+' C'+curves.flatMap(([u,v,j,k,x,y])=>[...pair([u,v]),...pair([j,k]),...pair([x,y])]).join(' ');
  const d='M'+border.map(p=>pair(p).join(' ')).join(' L')+'Z';
  window.L4pen={w,h,center,d,points};
})();
