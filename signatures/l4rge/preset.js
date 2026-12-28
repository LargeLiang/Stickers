// Keep the original slant of each signed version. The wider monoline style
// needs a little more stroke support when the print is reduced to icon size.
window.ROSTER=['斜锋','回环','流线'].map(style=>({name:'L4rGE-'+style,en:'L4rGE',style}));
Object.assign(INK[0],{angle:-.012,outlinePixels:1.35});
Object.assign(INK[1],{angle:0,outlinePixels:1.8});
Object.assign(INK[2],{angle:-.013,outlinePixels:3.9});
const {w,h,d}=window.L4pen;
window.INK.unshift({w,h,d,rule:'nonzero',angle:0,outlinePixels:1.65});
window.ROSTER.unshift({name:'L4rGE-连锋',en:'L4rGE',style:'连锋'});
