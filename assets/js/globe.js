// Natural Earth 1:50m land (public domain). Each latitude band stores its
// circumference in dots, then the start and end of each run of land dots.
import bands from "./land.json";

const TAU = Math.PI * 2;
const rad = Math.PI / 180;
const R = 238;
const initial = { lon: 107, lat: 24 };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Points are decorative, not a series of measured trade flows.
const hubs = {
  beijing: [116.4, 39.9], tokyo: [139.7, 35.7], hongkong: [114.2, 22.3],
  singapore: [103.8, 1.3], mumbai: [72.9, 19.1], dubai: [55.3, 25.2],
  jakarta: [106.8, -6.2], sydney: [151.2, -33.9], seoul: [127, 37.6],
  hamburg: [10, 53.6], nairobi: [36.8, -1.3], rotterdam: [4.5, 51.9],
  seattle: [-122.3, 47.6], sanfrancisco: [-122.4, 37.8], lima: [-77, -12],
  newyork: [-74, 40.7], london: [-.13, 51.5], saopaulo: [-46.6, -23.5],
  lagos: [3.4, 6.5], capetown: [18.4, -33.9], istanbul: [29, 41],
};
const routes = [
  ["beijing", "hamburg", .34], ["beijing", "singapore", .14],
  ["beijing", "tokyo", .11], ["tokyo", "seattle", .37],
  ["hongkong", "sanfrancisco", .47], ["seoul", "dubai", .23],
  ["singapore", "sydney", .24], ["mumbai", "hongkong", .14],
  ["singapore", "nairobi", .27], ["jakarta", "tokyo", .20],
  ["mumbai", "dubai", .1], ["dubai", "rotterdam", .2],
  ["saopaulo", "lima", .16], ["istanbul", "beijing", .23],
  ["london", "newyork", .31], ["saopaulo", "newyork", .3],
  ["sanfrancisco", "newyork", .19], ["saopaulo", "capetown", .32],
  ["lagos", "london", .22], ["capetown", "nairobi", .17],
];

function vector(lon, lat) {
  const d = Math.cos(lat * rad);
  return [d * Math.sin(lon * rad), Math.sin(lat * rad), d * Math.cos(lon * rad)];
}

function trajectory([origin, destination, altitude]) {
  const a = vector(...hubs[origin]);
  const b = vector(...hubs[destination]);
  return Array.from({ length: 101 }, (_, i) => {
    const t = i / 100;
    const v = a.map((value, j) => value * (1 - t) + b[j] * t);
    const scale = (1 + Math.sin(t * Math.PI) * altitude) / Math.hypot(...v);
    return v.map(value => value * scale);
  });
}

function landPoints() {
  const points = [];
  bands.forEach(([width, ...runs], row) => {
    const lat = (row + .5) * 180 / bands.length - 90;
    for (let i = 0; i < runs.length; i += 2) {
      for (let j = runs[i]; j < runs[i+1]; j++) {
        const lon = (j + .5) * 360 / width - 180;
        const variation = .5 + .25 * Math.cos(lon * .26 + lat * .35) +
          .25 * Math.sin(lon * 4.21 - lat * 8.9);
        points.push([...vector(lon, lat), variation]);
      }
    }
  });
  return points;
}

function projection(lon, lat) {
  const s = Math.sin(lon * rad), c = Math.cos(lon * rad);
  const m = Math.sin(lat * rad), n = Math.cos(lat * rad);
  return ([x, y, z]) => {
    const h = x * s + z * c;
    return [R * (x * c - z * s), R * (h * m - y * n), R * (h * n + y * m)];
  };
}

function circle(ctx, x, y, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function aura(ctx, x, y, size, color, power = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, size);
  g.addColorStop(0, color);
  g.addColorStop(.18, color + "80");
  g.addColorStop(.48, color + "20");
  g.addColorStop(1, color + "00");
  ctx.globalAlpha = power;
  circle(ctx, x, y, size, g);
  ctx.globalAlpha = 1;
}

function stroke(ctx, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function sky(ctx, light) {
  let seed = 23;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  aura(ctx, -62, 32, 345, light ? "#d1be9e" : "#815127", light ? .21 : .26);
  for (let i = 0; i < 1550; i++) {
    const d = random() * 185 + 219;
    const angle = random() * TAU;
    const x = Math.cos(angle) * d, y = Math.sin(angle) * d * .86;
    const alpha = Math.max(0, 1 - d / 405);
    ctx.globalAlpha = alpha * (.35 + random() * 1.45);
    circle(ctx, x, y, .22 + random() * .93, light ? "#6c5338" : i % 4 ? "#dfdbc9" : "#eca65a");
  }
  ctx.globalAlpha = 1;
  for (const [x,y] of [[-284,-128],[269,-181],[-228,207],[300,96],[-151,-256],[82,268]]) {
    ctx.beginPath();
    ctx.moveTo(x-5,y); ctx.lineTo(x+5,y);
    ctx.moveTo(x,y-5); ctx.lineTo(x,y+5);
    stroke(ctx, light ? "#86633980" : "#e9d6ad8a", 1);
  }
  ctx.beginPath();
  ctx.arc(0,0,R+24,0,TAU);
  ctx.setLineDash([1,6]);
  stroke(ctx, light ? "#7e6b4f80" : "#c1b99c85", 1.4);
  ctx.setLineDash([]);
  for (const [a,b] of [[-2.88,-2.12],[-1.41,-.63],[.2,.77],[1.42,2.05]]) {
    ctx.beginPath();
    ctx.arc(0,0,R+34,a,b);
    stroke(ctx, light ? "#92663960" : "#ccbfa058", .85);
  }
}

function orbit(ctx, front, light) {
  ctx.save();
  ctx.rotate(-.39);
  const line = ctx.createLinearGradient(-345,0,345,0);
  line.addColorStop(0, light ? "#8a5928aa" : "#e99a49aa");
  line.addColorStop(.42, light ? "#655a4430" : "#d6d2c642");
  line.addColorStop(1, light ? "#826037aa" : "#f5d7a4a6");
  ctx.beginPath();
  ctx.ellipse(0,0,354,111,0,front ? 0 : Math.PI, front ? Math.PI : TAU);
  stroke(ctx,line,.95);
  if (front) {
    ctx.beginPath();
    ctx.ellipse(0,0,361,115,0,.2,2.95);
    stroke(ctx,light ? "#90663c40" : "#eab17946",.65);
  }
  ctx.restore();
}

function earth(ctx, project, land, light) {
  const sea = ctx.createRadialGradient(30,-35,0,0,0,R);
  sea.addColorStop(0,"#171a19");
  sea.addColorStop(.62,"#121515");
  sea.addColorStop(.88,"#191c1b");
  sea.addColorStop(.97,"#393a34");
  sea.addColorStop(1,"#999481");
  ctx.save();
  ctx.shadowColor = light ? "#81735d54" : "#b68a4761";
  ctx.shadowBlur = 35 * ctx.getTransform().a;
  circle(ctx,0,0,R,sea);
  ctx.restore();
  ctx.save();
  ctx.clip();
  const diagonal = ctx.createLinearGradient(-190,125,195,-150);
  diagonal.addColorStop(0,"#a37e4c1c");
  diagonal.addColorStop(.4,"#191a1515");
  diagonal.addColorStop(1,"#dad4c521");
  ctx.fillStyle = diagonal;
  ctx.fillRect(-R,-R,2*R,2*R);
  ctx.beginPath();
  function gridLine(at, from, to) {
    let pen = false;
    for(let i=from;i<=to;i+=2) {
      const [x,y,z] = project(at(i));
      if (z > 0) {
        if (pen) ctx.lineTo(x,y);
        else ctx.moveTo(x,y);
      }
      pen = z > 0;
    }
  }
  for(let lon=-180;lon<180;lon+=15) gridLine(t=>vector(lon,t),-90,90);
  for(let lat=-75;lat<=75;lat+=15) gridLine(t=>vector(t,lat),-180,180);
  stroke(ctx,"#bfc4b839",.7);

  const dots = ctx.createLinearGradient(-R,80,R,-110);
  dots.addColorStop(0,"#d6a775");
  dots.addColorStop(.26,"#e0c9a7");
  dots.addColorStop(.53,"#d7d8cb");
  dots.addColorStop(.78,"#bfc9c2");
  dots.addColorStop(1,"#f4f3e3");
  ctx.fillStyle = dots;
  for (const point of land) {
    const [x,y,z] = project(point);
    if (z <= 0) continue;
    const intensity = point[3];
    const size = (1.04 + .61 * intensity) * (.64 + .36*z/R);
    ctx.globalAlpha = clamp(.43 + .52*intensity - y/R*.19, .3, .98);
    ctx.fillRect(x-size/2,y-size/2,size,size);
  }
  ctx.globalAlpha = 1;
  const shade = ctx.createLinearGradient(0,-R,0,R);
  shade.addColorStop(0,"#0a0a0800");
  shade.addColorStop(.47,"#100f0b00");
  shade.addColorStop(1,"#06070692");
  circle(ctx,0,0,R,shade);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(0,0,R,0,TAU);
  const edge = ctx.createLinearGradient(-R,96,R,-128);
  edge.addColorStop(0,"#e1b27e");
  edge.addColorStop(.5,"#a98c6e7a");
  edge.addColorStop(1,"#f4e8cf");
  stroke(ctx,edge,1.1);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (const [angle, color, size] of [[-1.03,"#ffe5b8",81],[2.98,"#e68e38",71]]) {
    const x = R * Math.cos(angle), y = R * Math.sin(angle);
    aura(ctx,x,y,size,color,.64);
    aura(ctx,x,y,size*.28,color,.87);
  }
  ctx.restore();
}

function beacon(ctx, x, y, color, size) {
  aura(ctx,x,y,21*size,color,.95);
  circle(ctx,x,y,size*4.2,color+"44");
  circle(ctx,x,y,size*2.45,"#fff7e1");
}

function drawNetwork(ctx, project, paths, light) {
  const lines = [];
  paths.forEach((path, i) => {
    const color = ["#ffb153","#ffda97","#ee9240","#ffc171"][i%4];
    const projected = path.map(project);
    const visible = projected.map(([x,y,z]) => z >= 0 || x*x+y*y > R*R);
    if (!visible.includes(true)) return;
    ctx.beginPath();
    projected.forEach(([x,y], j) => {
      if (!visible[j]) return;
      if (visible[j-1]) ctx.lineTo(x,y);
      else ctx.moveTo(x,y);
    });
    stroke(ctx, color+"1a", 3);
    stroke(ctx, light && projected[50][2] < 0 ? "#965414" : color+"df", 1.05);
    lines.push({ projected,visible,color,offset:i*.39 });
  });
  for (const [key, coords] of Object.entries(hubs)) {
    const [x,y,z]=project(vector(...coords));
    if (z<1) continue;
    const focus = key==="beijing";
    const color = focus ? "#ffb038" : "#ffa143";
    if (focus) {
      for (const radius of [9,15]) {
        ctx.beginPath();
        ctx.arc(x,y,radius,0,TAU);
        stroke(ctx, "#ffce8dca",1);
      }
    }
    beacon(ctx,x,y,color,focus ? 1.5 : .96);
  }
  return lines;
}

function initGlobe(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const container = canvas.parentElement;
  const motion = container.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const background = document.createElement("canvas");
  const base = background.getContext("2d");
  const land = landPoints();
  const paths = routes.map(trajectory);
  const center = { ...initial };
  let moving = !reduced.matches, visible = false, drag = null;
  let frame = 0, prior = 0, time = 0, lines = [], scale = 1;

  function paint() {
    base.setTransform(1,0,0,1,0,0);
    base.clearRect(0,0,background.width,background.height);
    base.setTransform(scale,0,0,scale,background.width/2,background.height/2);
    const light = document.documentElement.dataset.theme === "light";
    sky(base,light);
    orbit(base,false,light);
    base.rotate(-.16);
    const project = projection(center.lon,center.lat);
    earth(base,project,land,light);
    lines = drawNetwork(base,project,paths,light);
    base.rotate(.16);
    orbit(base,true,light);
    draw();
  }

  function draw() {
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(background,0,0);
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    ctx.save();
    ctx.rotate(-.16);
    for (const {projected,visible,color,offset} of lines) {
      const t = ((time*.095+offset)%1)*100;
      const i = Math.floor(t);
      if (!visible[i] || !visible[i+1]) continue;
      const [x,y]=projected[i], [x2,y2]=projected[i+1];
      const px = x+(x2-x)*(t-i), py = y+(y2-y)*(t-i);
      aura(ctx,px,py,10,color,.9);
      circle(ctx,px,py,1.45,"#ffffff");
    }
    ctx.restore();
    ctx.rotate(-.39);
    for (const phase of [.35, 2.85, 5.9]) {
      const a = (phase + time*.097) % TAU;
      const x = Math.cos(a)*354, y = Math.sin(a)*111;
      if (y > 0 || Math.hypot(x,y) > R) beacon(ctx,x,y,"#ffb666",.98);
    }
  }

  function animate(now) {
    if (now-prior >= 1000/30) {
      time += Math.min(70,now-prior) / 1000;
      prior = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    motion.classList.toggle("paused", !moving);
    motion.setAttribute("aria-label", moving ? "Pause animation" : "Play animation");
    if (moving && visible && !document.hidden && !drag) frame = requestAnimationFrame(animate);
  }

  container.hidden = false;
  motion.addEventListener("click", () => { moving = !moving; updateMotion(); });
  reduced.addEventListener("change", () => { moving = !reduced.matches; updateMotion(); });
  document.addEventListener("visibilitychange", updateMotion);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateMotion();
  }).observe(canvas);
  new ResizeObserver(() => {
    // Oversample the dot pattern to prevent interference on small displays.
    scale = Math.max(1.13, Math.min(window.devicePixelRatio || 1, 2) * canvas.clientWidth/800);
    background.width = canvas.width = Math.round(800*scale);
    background.height = canvas.height = Math.round(690*scale);
    paint();
  }).observe(canvas);
  new MutationObserver(paint).observe(document.documentElement,{ attributes:true, attributeFilter:["data-theme"] });
  canvas.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x:e.clientX, y:e.clientY, ...center };
    updateMotion();
  });
  canvas.addEventListener("pointermove", e => {
    if (!drag || !e.isPrimary) return;
    const speed = 185/canvas.clientWidth;
    center.lon = drag.lon - (e.clientX - drag.x)*speed;
    center.lat = clamp(drag.lat + (e.clientY - drag.y)*speed,-80,80);
    paint();
  });
  canvas.addEventListener("lostpointercapture", () => { drag = null; updateMotion(); });
  canvas.addEventListener("keydown", e => {
    switch (e.key) {
      case "ArrowLeft": center.lon -= 10; break;
      case "ArrowRight": center.lon += 10; break;
      case "ArrowUp": center.lat = Math.min(80,center.lat+10); break;
      case "ArrowDown": center.lat = Math.max(-80,center.lat-10); break;
      case "Home": Object.assign(center,initial); break;
      default: return;
    }
    e.preventDefault();
    paint();
  });
}

initGlobe(document.getElementById("globe"));
