// Standalone contact sheets. A private renderer keeps the viewer's lighting and selection intact.
(() => {
  'use strict';
  const themes = {
    cologne: {
      accent:'#5bebb0', dark:'#080e10', light:'#233337', wash:'#114238',
      brand:'Team Falcons', title:'2026 科隆 Major', english:'IEM Cologne Major 2026'
    },
    're-ignition': {
      accent:'#ff6957', dark:'#110e11', light:'#352c31', wash:'#4c181b',
      brand:'危机合约', title:'重燃测试作战', english:'Re-Ignition', number:'01'
    },
    indigo: {
      accent:'#f9eb44', dark:'#080e1c', light:'#24365c', wash:'#112e6e',
      brand:'危机合约', title:'浸蓝测试作战', english:'Indigo', number:'02'
    }
  };
  const white = '#f4f7f6', muted = '#bcc6cb', hairline = '#e4eff524';
  const tiers = ['普通','闪亮','全息','金色'];
  const colors = ['#97b9ff','#c4a6ff','#ff9cdc','#ffcf73'];
  const display = '"Segoe UI", "Microsoft YaHei UI", "PingFang SC", sans-serif';
  const mono = '"Consolas", "SFMono-Regular", monospace';
  const pad = n => String(n).padStart(2,'0');
  let renderer;

  // A section of a rose window, constructed from twelve paired lancets.
  function rose(g,x,y,r,faze) {
    g.save();
    g.translate(x,y);
    g.scale(r/100,r/100);
    const petal = new Path2D('M0 -15 Q-15 -34 -12 -53 Q-10 -65 0 -78 Q10 -65 12 -53 Q15 -34 0 -15Z');
    const pane = new Path2D('M0 -23 Q-3 -47 0 -73 Q18 -50 0 -23Z');
    const spandrel = new Path2D('M0 -38 Q3 -66 16 -79 L0 -96 L-16 -79 Q-3 -66 0 -38Z');
    const glass=faze?['#d91339','#9d233e','#ff7184','#ffbf94','#bd365a','#f12134']
      :['#26a683','#318c9d','#6dddae','#e7b66e','#368cba','#28bc87'];
    g.strokeStyle=faze?'#ff96a4':'#8ef5ca';
    g.lineWidth=.65;
    for(let i=0; i<12; i++){
      g.rotate(Math.PI/12);
      g.fillStyle=glass[(i+3)%6];
      g.globalAlpha=.19; g.fill(spandrel);
      g.globalAlpha=.35; g.stroke(spandrel);
      g.rotate(Math.PI/12);
      g.fillStyle=glass[i%6];
      g.globalAlpha=.29; g.fill(petal); g.fill(pane);
      g.globalAlpha=.43; g.stroke(petal);
    }
    for(const radius of [9,15,81,96,100]){
      g.beginPath(); g.arc(0,0,radius,0,Math.PI*2); g.stroke();
    }
    g.restore();
  }

  window.makeProof = function makeProof(key,mode='full') {
    const edition=window.EDITIONS[key];
    if(!edition || !themes[key]) throw new Error('未知印花系列：'+key);
    if(mode!=='full' && mode!=='hero') throw new Error('未知预览规格：'+mode);
    const {roster,art}=edition, hero=mode==='hero', cologne=key==='cologne';
    const club=cologne&&art.teamFor(0),faze=club&&club.faze;
    const theme=faze?{...themes.cologne,brand:club.name,accent:club.accent,
      dark:'#100b0e',light:'#3c1a24',wash:'#530d1a'}:themes[key];
    const labels=['PAPER',cologne?'FOIL':'GLITTER','HOLO','GOLD'];
    const canvas=document.createElement('canvas');
    const W=canvas.width=hero?1800:2160;
    const H=canvas.height=hero?1080:336+428*roster.length+52;
    const g=canvas.getContext('2d');
    g.imageSmoothingQuality='high';
    g.textBaseline='middle';
    renderer ||= new StickerRenderer(document.createElement('canvas'));
    if(faze&&!renderer.engine.lost)throw Error('WebGL is required for the reference finishes');

    function box(x,y,w,h,fill){
      g.fillStyle=fill; g.fillRect(x,y,w,h);
    }
    function text(str,x,y,size,weight,fill,align='left',width=W,font=display){
      g.font=weight+' '+size+'px '+font;
      g.fillStyle=fill; g.textAlign=align;
      g.fillText(str,x,y,width);
    }
    function slash(x,y,width,height,fill){
      g.save();
      g.translate(x,y); g.transform(1,0,-.38,1,0,0);
      box(-width/2,-height/2,width,height,fill);
      g.restore();
    }
    function brand(x,y){
      for(let j=0;j<3;j++) slash(x+8+11*j,y,7,23,theme.accent);
      text(theme.brand,x+55,y,27,700,theme.accent);
    }
    function header(x,y,w,h){
      g.save();
      g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);
      const glow=g.createLinearGradient(0,h,w,0);
      glow.addColorStop(0,theme.dark); glow.addColorStop(1,theme.wash);
      box(0,0,w,h,glow);
      if(cologne){
        rose(g,w-(hero?36:60),hero?42:100,hero?211:304,faze);
      }else if(key==='re-ignition'){
        for(let j=0;j<12;j++){
          slash(w-250+32*j,0,j%3===0?15:2,2*h+50,theme.accent+'45');
        }
      }else{
        for(let j=0;j<24;j++){
          g.beginPath();
          g.moveTo(w-345+j*11,-10);
          g.bezierCurveTo(w-305+j*14,200,w+40-j*4,40,w+15,285+j*10);
          g.strokeStyle=j%6===0?'#ffe97155':'#82ceff54';
          g.lineWidth=1.8;g.stroke();
        }
      }
      const veil=g.createLinearGradient(hero?0:w-740,0,w,hero?240:0);
      veil.addColorStop(0,theme.dark+'f0');veil.addColorStop(.56,theme.dark+'83');
      veil.addColorStop(1,theme.dark+'0a');
      box(0,0,w,h,veil);
      g.restore();
    }
    function print(i,tier,x,y,side){
      const img=renderer.render(768,i,tier,0,0,1,art);
      if(renderer.engine?.lost?.()) throw new Error('印花渲染中断');
      const glow=g.createRadialGradient(x,y,0,x,y,side*.63);
      glow.addColorStop(0,theme.light);glow.addColorStop(1,theme.light+'00');
      box(x-side*.64,y-side*.64,side*1.28,side*1.28,glow);
      g.save();
      g.shadowColor='#00000094';g.shadowOffsetY=10;g.shadowBlur=18;
      g.drawImage(img,x-side/2,y-side/2,side,side);
      g.restore();
    }
    function heroTitle(){
      header(36,36,432,504);
      brand(68,95);
      if(cologne){
        text('2026 科隆',66,223,64,800,white);
        text('Major',62,300,84,800,white);
        text(theme.english,69,373,25,500,muted);
      }else{
        text(theme.title.slice(0,2),64,216,81,800,white);
        text(theme.title.slice(2),64,304,63,800,white);
        text('CC '+theme.number+'   /   '+theme.english,69,373,25,600,muted);
      }
      text('签名印花',68,493,26,600,white);
      colors.forEach((c,j)=>slash(365+j*18,493,12,18,c));
    }
    function heroCaption(name,tier,x,y){
      // Centre the combined name and finish, including long handles.
      g.font='700 30px '+display;
      const span=Math.min(266,g.measureText(name).width);
      const left=x-(span+98)/2;
      text(name,left,y,30,700,white,'left',266);
      slash(left+span+24,y,4,20,colors[tier]);
      text(tiers[tier],left+span+48,y,25,600,colors[tier]);
    }
    function drawHero(){
      const finishes=[2,3,0,3,0,1,2];
      for(let i=0;i<roster.length;i++){
        const x=252+432*((i+1)%4), y=36+504*Math.floor((i+1)/4);
        print(i,finishes[i],x,y+219,392);
        heroCaption(roster[i].name,finishes[i],x,y+457);
      }
      heroTitle();
      for(let i=1;i<4;i++) box(36+i*432,36,1.5,1008,hairline);
      box(36,540,1728,1.5,hairline);
      box(36,36,112,4,theme.accent);
    }
    function drawFull(){
      header(0,0,W,240);
      brand(68,64);
      text(theme.title,64,153,73,800,white);
      const divider=64+g.measureText(theme.title).width+53;
      slash(divider,156,5,62,theme.accent);
      text('签名印花',divider+46,156,51,700,white);
      text(cologne?theme.english:'Contingency Contract   /   '+theme.number+'   '+theme.english,
        W-478,160,32,600,white,'right',690);
      box(56,240,W-112,2,hairline);
      text(pad(roster.length)+' × 04',79,289,25,600,muted,'left',210,mono);
      for(let j=0;j<4;j++){
        const x=312+448*j;
        slash(x+78,289,11,24,colors[j]);
        text(tiers[j],x+106,288,30,700,white);
        text(labels[j],x+191,290,26,600,colors[j],'left',182,mono);
      }
      for(let i=0;i<roster.length;i++){
        const y=336+428*i;
        text(pad(i+1),80,y+186,26,600,theme.accent,'left',80,mono);
        text(roster[i].name,78,y+235,35,700,white,'left',218);
        for(let j=0;j<4;j++) print(i,j,536+448*j,y+214,398);
      }
      for(let j=0;j<4;j++) box(312+448*j,336,1.5,H-388,hairline);
      for(let i=0;i<=roster.length;i++) box(56,336+428*i,W-112,1.5,hairline);
      box(56,336,88,4,theme.accent);
    }
    box(0,0,W,H,theme.dark);
    if(hero) drawHero(); else drawFull();
    return canvas;
  };
})();
