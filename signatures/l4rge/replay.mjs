import {folderFor, save} from '../../tools/outputs.mjs';

globalThis.window = globalThis;
await import('./pen.js');
const { w, h, d, points } = window.L4pen;
const data = JSON.stringify({
  w, h, d,
  points: points.map(p => p.map(v => Math.round(v * 1000) / 1000))
}).replaceAll('<', '\\u003c');

// This function is embedded in the exported file, with no runtime dependencies.
function replay(signature) {
  'use strict';
  const { w, h, d, points } = signature;
  const $ = id => document.getElementById(id);
  const paper = $('paper'), ctx = paper.getContext('2d'), outline = new Path2D(d);
  const seek = $('seek'), play = $('play'), slow = $('slow'), tip = $('tip');
  const end = points.length - 1;
  let drawn = -1, progress = 0, frame = 0, lastTime = 0, rate = 1;

  function pointAt(t) {
    const i = Math.floor(t), f = t - i;
    if (f === 0) return points[i];
    return points[i].map((v, j) => v + f * (points[i + 1][j] - v));
  }

  // Sweep the nib between adjacent pressure samples using their outer tangents.
  // Only the traversed segments contribute ink, even at self-intersections.
  function sweep([x, y, r], [u, v, s]) {
    const dx = u - x, dy = v - y, length = Math.hypot(dx, dy);
    if (length <= Math.abs(r - s)) {
      const [a, b, radius] = r >= s ? [x, y, r] : [u, v, s];
      ctx.moveTo(a + radius, b);
      ctx.arc(a, b, radius, 0, 2 * Math.PI);
    } else {
      const angle = Math.atan2(dy, dx), offset = Math.acos((r - s) / length);
      const a = angle + offset, b = angle - offset;
      ctx.moveTo(x + r * Math.cos(a), y + r * Math.sin(a));
      ctx.arc(x, y, r, a, b + 2 * Math.PI);
      ctx.arc(u, v, s, b, a);
    }
    ctx.closePath();
  }

  function draw(value) {
    progress = value;
    const next = value * end, head = pointAt(next);
    if (drawn < 0 || next < drawn || value === 1) {
      ctx.clearRect(0, 0, w, h);
      drawn = 0;
    }
    if (value === 1) {
      ctx.fill(outline, 'nonzero');
    } else if (next > drawn) {
      ctx.beginPath();
      for (let i = Math.floor(drawn); i < next; i++) {
        sweep(points[i], i + 1 <= next ? points[i + 1] : head);
      }
      ctx.fill();
    }
    drawn = next;
    tip.hidden = value === 1;
    tip.style.left = head[0] / w * 100 + '%';
    tip.style.top = head[1] / h * 100 + '%';
    seek.value = Math.round(value * seek.max);
    const percent = Math.floor(value * 100) + '%';
    $('pct').textContent = percent;
    seek.setAttribute('aria-valuetext', percent);
    seek.style.setProperty('--p', value * 100 + '%');
  }

  function resize() {
    const scale = Math.min(3, window.devicePixelRatio || 1);
    const rect = paper.getBoundingClientRect();
    paper.width = Math.max(1, Math.round(rect.width * scale));
    paper.height = Math.max(1, Math.round(rect.height * scale));
    ctx.setTransform(paper.width / w, 0, 0, paper.height / h, 0, 0);
    ctx.fillStyle = '#1b1a18';
    drawn = -1;
    draw(progress);
  }

  function updateButton() {
    const ended = progress === 1;
    play.dataset.icon = frame ? 'pause' : ended ? 'replay' : 'start';
    $('label').textContent = frame ? '暂停' : ended ? '重播' : progress ? '继续' : '播放';
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    updateButton();
  }

  function tick(now) {
    const elapsed = Math.min(80, Math.max(0, now - lastTime));
    lastTime = now;
    draw(Math.min(1, progress + elapsed * rate / 4800));
    if (progress === 1) pause();
    else frame = requestAnimationFrame(tick);
  }

  function start() {
    if (progress === 1) draw(0);
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
    updateButton();
  }

  play.onclick = () => frame ? pause() : start();
  slow.onclick = () => {
    rate = rate === 1 ? 0.5 : 1;
    slow.setAttribute('aria-pressed', rate === 0.5);
  };
  seek.onpointerdown = pause;
  seek.oninput = () => {
    draw(seek.valueAsNumber / seek.max);
    pause();
  };
  new ResizeObserver(resize).observe(paper);
  resize();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    draw(1);
    updateButton();
  } else start();
}

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>L4rGE · 连笔演示</title>
<style>
:root{--ink:#1b1a18;--red:#c63d2b;--line:#e4e1dc;color:var(--ink);background:#fff;font:15px "PingFang SC","Microsoft YaHei",sans-serif}
*{box-sizing:border-box}
body{margin:0;display:grid;place-items:center;min-height:100vh;min-height:100svh}
main{width:min(90vw,960px);padding:24px 0}
header,footer,.timeline,button{display:flex;align-items:center}
header{border-bottom:1px solid var(--line);padding-bottom:17px;gap:15px}
h1{font:italic bold 26px/1 Georgia,serif;margin:0}
header span{font-size:14px;letter-spacing:.12em;color:#605d58}
header::before{content:"";width:5px;height:21px;background:var(--red);transform:skew(-15deg);margin-left:3px}
figure{position:relative;width:96%;max-width:${(w / h * 54).toFixed(2)}svh;aspect-ratio:${w}/${h};margin:clamp(30px,6vh,70px) auto}
canvas{width:100%;height:100%;display:block}
#tip{position:absolute;transform:translate(-50%,-50%);background:var(--red);width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 1.5px white,0 0 0 5px #c63d2b25;pointer-events:none}
footer{border-top:1px solid var(--line);padding-top:18px;gap:24px}
button{background:white;border:1px solid #d7d3cd;border-radius:6px;justify-content:center;gap:8px;font:inherit;font-size:14px;height:42px;min-width:104px;color:inherit;cursor:pointer}
button:focus-visible,input:focus-visible{outline:2px solid var(--red);outline-offset:3px}
#play{color:white;background:var(--ink);border-color:var(--ink)}
#play svg{width:16px;height:16px;fill:currentColor}
path{display:none}
[data-icon=start] .start,[data-icon=pause] .pause,[data-icon=replay] .replay{display:block}
#slow span{font:600 13px system-ui,sans-serif}
#slow[aria-pressed=true]{color:#af2e20;border-color:var(--red);background:#fff5f3}
.timeline{flex:1;min-width:0;gap:10px}
input{appearance:none;margin:0;height:36px;min-width:0;flex:1;cursor:pointer;background:linear-gradient(to right,var(--red) var(--p),var(--line) var(--p)) center/100% 3px no-repeat}
input::-webkit-slider-thumb{appearance:none;border-radius:50%;width:14px;height:14px;background:var(--red)}
input::-moz-range-thumb{border:none;border-radius:50%;width:14px;height:14px;background:var(--red)}
#pct{font:14px ui-monospace,Consolas,monospace;width:4ch;text-align:right;color:#5d5a55}
@media(max-width:560px){
  header{padding-bottom:14px}
  figure{width:100%;margin:48px auto}
  footer{display:grid;grid-template-columns:1fr 1fr;gap:9px 12px;padding-top:6px}
  .timeline{grid-area:1/1/2/3}
  button{height:46px}
}
@media(max-height:460px) and (orientation:landscape){
  main{padding:12px 0}header{padding-bottom:8px}footer{padding-top:9px;gap:15px}
  figure{margin:14px auto;max-width:${(w / h * 49).toFixed(2)}svh}
}
</style>
</head>
<body>
<main>
  <header><h1>L4rGE</h1><span>连笔演示</span></header>
  <figure>
    <canvas id="paper" role="img" aria-label="L4rGE 手写签名，朱红圆点标示笔尖位置"></canvas>
    <i id="tip" aria-hidden="true" hidden></i>
  </figure>
  <footer>
    <button id="play" data-icon="start">
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path class="start" d="M4 2L18 10 4 18Z"/>
        <path class="pause" d="M4 3H8V17H4ZM12 3H16V17H12Z"/>
        <path class="replay" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 8A7.2 7.2 0 1 1 4 14M3 3V8H8"/>
      </svg>
      <span id="label">播放</span>
    </button>
    <div class="timeline">
      <input type="range" id="seek" aria-label="书写进度" min="0" max="1000" value="0">
      <span id="pct" aria-hidden="true">0%</span>
    </div>
    <button id="slow" aria-pressed="false">慢放 <span>0.5×</span></button>
  </footer>
</main>
<script>(${replay.toString()})(${data});</script>
</body>
</html>`;

save(folderFor('l4rge'), 'ink/replay.html', html);
