/* ===== EDIT THESE TO ADJUST POSITIONS (the picture uses a 1600 x 1199 grid) ===== */
const CONFIG = {
  routeA: "M328 635 L558 736",                                                        // entrance -> walkway beside Bed 1
  routeE: "M558 736 C568 712 612 655 650 598 C676 560 672 522 652 487 S636 455 631 446", // walkway -> Bed 1
  routeG: "M558 736 L835 858",                                                        // along the front to Bed 3's walkway
  routeH: "M835 858 C860 800 900 720 950 665 S1005 620 1024 600",                     // walkway -> Bed 3
  dest1: { x: 630, y: 445 },    // tip of the Bed 1 pin
  dest3: { x: 1024, y: 600 },   // tip of the Bed 3 pin
  focus1: { x: 560, y: 590 },
  focus3: { x: 950, y: 720 },
  zoom: 1.8, zoomPhone: 1.35
};
/* Tip: add ?debug=1 to the page link, then click the picture to see x,y coordinates. */

const $ = id => document.getElementById(id);
const stage = $("stage"), inner = $("inner"), status = $("status");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let token = 0, view = 0;                        // view: 0 full, 1 Bed 1, 2 Bed 3
const wait = ms => new Promise(r => setTimeout(r, reduce ? 10 : ms));
const say = t => status.textContent = t;
const Z = () => stage.clientWidth < 600 ? CONFIG.zoomPhone : CONFIG.zoom;
const LABEL = ["⤡ Zoom to Bed 1", "⤡ Zoom to Bed 3", "⤢ Full view"];

function mk(id, d) {
  const route = $("route" + id), base = $("base" + id), flow = $("flow" + id);
  [route, base, flow].forEach(p => p.setAttribute("d", d));
  const len = route.getTotalLength(), start = $("start" + id), first = route.getPointAtLength(0);
  if (start) start.setAttribute("transform", `translate(${first.x},${first.y})`);
  return { route, base, flow, len, walker: $("walkerA"), start };
}
const A = mk("A", CONFIG.routeA), E = mk("E", CONFIG.routeE), G = mk("G", CONFIG.routeG), H = mk("H", CONFIG.routeH);
$("dest1").setAttribute("transform", `translate(${CONFIG.dest1.x},${CONFIG.dest1.y})`);
$("dest3").setAttribute("transform", `translate(${CONFIG.dest3.x},${CONFIG.dest3.y})`);

function fit() {                                // keep dots, labels and pins readable on small screens
  const k = stage.clientWidth / 1600;
  inner.style.setProperty("--f", Math.min(1.6, Math.max(1, 0.58 / k)).toFixed(3));
}
function setView(n, animate = true) {           // 0 full, 1 Bed 1, 2 Bed 3
  view = n; $("zoomBtn").textContent = LABEL[n];
  const w = stage.clientWidth, h = stage.clientHeight, k = w / 1600, s = Z();
  const f = n === 1 ? CONFIG.focus1 : CONFIG.focus3;
  inner.style.transition = animate ? "" : "none";
  inner.style.transform = n === 0 ? "translate(0,0) scale(1)"
    : `translate(${w / 2 - f.x * k * s}px,${h / 2 - f.y * k * s}px) scale(${s})`;
}
function prep(r) {
  r.route.style.transition = "none";
  r.route.style.strokeDasharray = r.len; r.route.style.strokeDashoffset = r.len;
  r.base.style.opacity = 0; r.flow.classList.remove("run");
  r.walker.style.opacity = 0; if (r.start) r.start.style.opacity = 0;
}
function reset() {
  [A, E, G, H].forEach(prep);
  document.querySelectorAll(".dim,.glow").forEach(e => e.style.opacity = 0);
  document.querySelectorAll(".dest").forEach(d => { d.style.opacity = 0; d.classList.remove("show"); });
  setView(0, false);
}
function walk(r, ms, alive) {
  if (r.start) r.start.style.opacity = 1;
  r.base.style.opacity = .85; r.walker.style.opacity = 1;
  const t0 = performance.now(), dur = reduce ? 1 : ms;
  return new Promise(res => (function step(now) {
    if (!alive()) return res();
    const p = Math.min((now - t0) / dur, 1), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const pt = r.route.getPointAtLength(r.len * e);
    r.route.style.strokeDashoffset = r.len * (1 - e);
    r.walker.setAttribute("transform", `translate(${pt.x},${pt.y})`);
    p < 1 ? requestAnimationFrame(step) : res();
  })(t0));
}
const flowOn = r => { r.flow.classList.add("run"); r.walker.style.opacity = 0; };
const show = (dest, glow) => { $(glow).style.opacity = 1; $(dest).style.opacity = 1; $(dest).classList.add("show"); };

async function play() {
  const me = ++token, alive = () => me === token;
  reset(); await wait(80);

  say("Start at the entrance");
  $("dimA").style.opacity = .38;
  await wait(700); if (!alive()) return;
  await walk(A, 2000, alive); if (!alive()) return; flowOn(A);
  await walk(E, 1800, alive); if (!alive()) return; flowOn(E);

  say("Bed 1 — TENCEL");
  show("dest1", "glow1"); await wait(600); if (!alive()) return;
  setView(1); await wait(2700); if (!alive()) return;
  setView(0); await wait(1900); if (!alive()) return;

  say("Now walk on to Bed 3");
  await walk(G, 1800, alive); if (!alive()) return; flowOn(G);
  await walk(H, 1500, alive); if (!alive()) return; flowOn(H);

  say("Bed 3 — TENCEL");
  show("dest3", "glow3"); await wait(600); if (!alive()) return;
  setView(2); await wait(2700); if (!alive()) return;
  setView(0); await wait(1800); if (!alive()) return;
  say("Tencel is at Bed 1 & Bed 3");
}

$("replay").onclick = play;
$("zoomBtn").onclick = () => setView((view + 1) % 3);
const refit = () => { fit(); setView(view, false); };
addEventListener("resize", refit);
addEventListener("orientationchange", () => setTimeout(refit, 300));
fit();

if (new URLSearchParams(location.search).has("debug")) {
  stage.addEventListener("click", e => {
    const r = inner.getBoundingClientRect();
    say(`x: ${Math.round((e.clientX - r.left) / (r.width / 1600))}  y: ${Math.round((e.clientY - r.top) / (r.height / 1199))}`);
  });
}

// Load the booth picture: smaller file on phones; look in assets/ first, then the main folder
function loadMap(img) {
  const n = img.dataset.map, w = Math.min(screen.width, innerWidth) <= 700 ? 800 : 1400;
  const list = [`assets/${n}-${w}.webp`, `assets/${n}.jpg`, `${n}-${w}.webp`, `${n}.jpg`, `assets/${n}.png`, `${n}.png`];
  return new Promise(resolve => {
    (function next(i) {
      if (i >= list.length) return resolve(false);
      const t = new Image();
      t.onload = () => { img.src = list[i]; resolve(true); };
      t.onerror = () => next(i + 1);
      t.src = list[i];
    })(0);
  });
}
const timeout = new Promise(r => setTimeout(() => r("timeout"), 15000));
Promise.race([Promise.all([...document.querySelectorAll(".scene img")].map(loadMap)), timeout]).then(res => {
  if (Array.isArray(res) && res.includes(false)) {
    $("loading").innerHTML = "<span>The map picture could not be loaded.<br>Please check that the <b>assets</b> folder was uploaded.</span>";
    $("loading").style.textAlign = "center"; $("loading").style.padding = "20px";
    return;
  }
  $("loading").classList.add("hide");
  play();
});
