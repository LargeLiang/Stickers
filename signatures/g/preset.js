window.ROSTER=[{name:'apostata',en:'签名 G'}];
// Rotate all contour points together so the long entry stroke is at the left.
// Keep the drop shadow in the same direction as on the other plates.
{
  const mark=window.INK[0];
  const {w,h,d}=mark;
  if(h>w){
    mark.d=d.replace(/(\d+) (\d+)/g,(_,x,y)=>y+' '+(w-Number(x)));
    mark.w=h;mark.h=w;
  }
  Object.assign(mark,{angle:0,maxHeight:310,baseline:616,outlinePixels:2.6});
}
