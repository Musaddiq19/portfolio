const canvas = document.querySelector("#scene");
const ctx = canvas.getContext("2d");
const cursor = document.querySelector(".cursor");
const timeline = document.querySelector(".timeline");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let width = 0;
let height = 0;
let pixelRatio = 1;
let scrollY = window.scrollY;
let pointerX = 0.5;
let pointerY = 0.5;
let t = 0;

const particles = [];
const rings = [];

function resize() {
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * pixelRatio);
  canvas.height = Math.floor(height * pixelRatio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  createScene();
}

function createScene() {
  particles.length = 0;
  rings.length = 0;
  const count = width < 700 ? 72 : 128;

  for (let i = 0; i < count; i += 1) {
    particles.push({
      angle: (Math.PI * 2 * i) / count,
      radius: 105 + Math.random() * Math.min(width, height) * 0.45,
      speed: 0.0009 + Math.random() * 0.0018,
      size: 1 + Math.random() * 2.2,
      depth: Math.random() * 1.8 + 0.2,
      hue: Math.random() > 0.5 ? "244, 201, 106" : "113, 231, 198",
    });
  }

  for (let i = 0; i < 7; i += 1) {
    rings.push({
      radius: 76 + i * 42,
      tilt: i * 0.32,
      alpha: 0.09 + i * 0.018,
      speed: 0.002 + i * 0.00028,
    });
  }
}

function drawInfinity(cx, cy, scale, phase) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(phase * 0.7) * 0.04);
  ctx.lineWidth = Math.max(1, scale * 0.015);
  ctx.shadowBlur = 32;
  ctx.shadowColor = "rgba(244, 201, 106, 0.48)";

  for (let layer = 0; layer < 4; layer += 1) {
    ctx.beginPath();
    for (let i = 0; i <= 360; i += 1) {
      const a = (i / 360) * Math.PI * 2;
      const x = scale * Math.sin(a);
      const y = scale * 0.42 * Math.sin(a) * Math.cos(a);
      const wobble = Math.sin(a * 3 + phase + layer) * scale * 0.012;
      if (i === 0) ctx.moveTo(x, y + wobble);
      else ctx.lineTo(x, y + wobble);
    }
    const gradient = ctx.createLinearGradient(-scale, 0, scale, 0);
    gradient.addColorStop(0, `rgba(244, 201, 106, ${0.1 + layer * 0.08})`);
    gradient.addColorStop(0.48, `rgba(245, 242, 234, ${0.2 + layer * 0.08})`);
    gradient.addColorStop(1, `rgba(113, 231, 198, ${0.12 + layer * 0.09})`);
    ctx.strokeStyle = gradient;
    ctx.stroke();
    ctx.scale(0.92, 0.92);
  }
  ctx.restore();
}

function drawRing(cx, cy, ring, phase) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(phase * ring.speed * 90 + ring.tilt);
  ctx.scale(1, 0.34 + Math.sin(phase * 0.6 + ring.tilt) * 0.07);
  ctx.beginPath();
  ctx.ellipse(0, 0, ring.radius, ring.radius, 0, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(245, 242, 234, ${ring.alpha})`;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function draw() {
  t += prefersReducedMotion ? 0 : 1;
  scrollY = window.scrollY;
  ctx.clearRect(0, 0, width, height);

  const cx = width * (0.62 + (pointerX - 0.5) * 0.08);
  const cy = height * (0.44 + (pointerY - 0.5) * 0.08) - scrollY * 0.08;
  const scale = Math.min(width, height) * (width < 700 ? 0.34 : 0.42);
  const phase = t * 0.018;

  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 1.55);
  glow.addColorStop(0, "rgba(244, 201, 106, 0.18)");
  glow.addColorStop(0.42, "rgba(113, 231, 198, 0.08)");
  glow.addColorStop(1, "rgba(7, 8, 11, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  rings.forEach((ring) => drawRing(cx, cy, ring, phase));
  drawInfinity(cx, cy, scale, phase);

  particles.forEach((p) => {
    const a = p.angle + t * p.speed;
    const perspective = 1 / (p.depth + 0.6 + Math.sin(a + phase) * 0.16);
    const x = cx + Math.cos(a) * p.radius * perspective + Math.sin(phase + p.depth) * 22;
    const y = cy + Math.sin(a * 1.25) * p.radius * 0.42 * perspective;
    const alpha = 0.16 + perspective * 0.34;
    ctx.beginPath();
    ctx.arc(x, y, p.size * perspective * 1.8, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${p.hue}, ${alpha})`;
    ctx.fill();
  });

  requestAnimationFrame(draw);
}

function revealOnScroll() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.16, rootMargin: "0px 0px -8% 0px" }
  );

  document.querySelectorAll("[data-reveal]").forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index * 55, 360)}ms`;
    observer.observe(item);
  });
}

function updateTimeline() {
  if (!timeline) return;
  const rect = timeline.getBoundingClientRect();
  const progress = 1 - Math.max(0, Math.min(1, rect.top / (window.innerHeight * 0.78)));
  timeline.style.setProperty("--scroll-progress", progress.toFixed(3));
}

window.addEventListener("resize", resize);
window.addEventListener("scroll", updateTimeline, { passive: true });
window.addEventListener("pointermove", (event) => {
  pointerX = event.clientX / window.innerWidth;
  pointerY = event.clientY / window.innerHeight;
  if (cursor) {
    cursor.style.left = `${event.clientX}px`;
    cursor.style.top = `${event.clientY}px`;
  }
});

document.querySelectorAll("a, button, .project-card, .service-card").forEach((element) => {
  element.addEventListener("pointerenter", () => cursor?.classList.add("is-active"));
  element.addEventListener("pointerleave", () => cursor?.classList.remove("is-active"));
});

resize();
revealOnScroll();
updateTimeline();
draw();
