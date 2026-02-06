const KM_PER_PIXEL = 3;

const canvas = document.getElementById("mapCanvas");
const ctx = canvas.getContext("2d");

const openBtn = document.getElementById("openBtn");
const clearBtn = document.getElementById("clearBtn");
const fileInput = document.getElementById("fileInput");

const zoomInBtn = document.getElementById("zoomInBtn");
const zoomOutBtn = document.getElementById("zoomOutBtn");
const fitBtn = document.getElementById("fitBtn");
const resetViewBtn = document.getElementById("resetViewBtn");

const kmText = document.getElementById("kmText");
const pxText = document.getElementById("pxText");

let img = new Image();
let imgLoaded = false;

// View transform (image -> screen): screen = pan + image * zoom
let zoom = 1;
let panX = 0;
let panY = 0;

let A = null;
let B = null;

const ZOOM_MIN = 0.05;
const ZOOM_MAX = 40;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function resize() {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
  draw();
}
window.addEventListener("resize", resize);
resize();

function screenToImage(x, y) {
  return { x: (x - panX) / zoom, y: (y - panY) / zoom };
}

function imageToScreen(x, y) {
  return { x: panX + x * zoom, y: panY + y * zoom };
}

function fitToScreen() {
  if (!imgLoaded) return;
  zoom = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
  zoom = clamp(zoom, ZOOM_MIN, ZOOM_MAX);
  panX = (canvas.width - img.naturalWidth * zoom) / 2;
  panY = (canvas.height - img.naturalHeight * zoom) / 2;
  draw();
}

function resetView() {
  if (!imgLoaded) return;
  zoom = 1;
  panX = 0;
  panY = 0;
  draw();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!imgLoaded) return;

  ctx.drawImage(img, panX, panY, img.naturalWidth * zoom, img.naturalHeight * zoom);

  if (A) drawPoint(A, "A");
  if (B) drawPoint(B, "B");
  if (A && B) drawLine(A, B);
}

function drawPoint(p, label) {
  const s = imageToScreen(p.x, p.y);
  ctx.fillStyle = "red";
  ctx.beginPath();
  ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.font = "14px system-ui";
  ctx.fillText(label, s.x + 6, s.y - 6);
}

function drawLine(a, b) {
  const sa = imageToScreen(a.x, a.y);
  const sb = imageToScreen(b.x, b.y);

  ctx.strokeStyle = "white";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sa.x, sa.y);
  ctx.lineTo(sb.x, sb.y);
  ctx.stroke();

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const px = Math.hypot(dx, dy);

  kmText.textContent = (px * KM_PER_PIXEL).toFixed(2) + " km";
  pxText.textContent = px.toFixed(2) + " px";
}

canvas.addEventListener("click", (e) => {
  if (!imgLoaded) return;
  const rect = canvas.getBoundingClientRect();
  const p = screenToImage(e.clientX - rect.left, e.clientY - rect.top);

  if (!A || (A && B)) {
    A = p;
    B = null;
  } else {
    B = p;
  }
  draw();
});

// Mouse wheel zoom (zoom around cursor)
canvas.addEventListener(
  "wheel",
  (e) => {
    if (!imgLoaded) return;

    // Prevent the page from scrolling
    e.preventDefault();

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // Image coords under the mouse before zoom
    const before = screenToImage(mx, my);

    // Smooth-ish zoom factor (trackpad friendly)
    const factor = Math.exp(-e.deltaY * 0.001);
    const newZoom = clamp(zoom * factor, ZOOM_MIN, ZOOM_MAX);

    // If clamped, still keep cursor-anchored math correct
    zoom = newZoom;

    // Keep the same image point under the cursor
    panX = mx - before.x * zoom;
    panY = my - before.y * zoom;

    draw();
  },
  { passive: false }
);

// Buttons
zoomInBtn?.addEventListener("click", () => {
  if (!imgLoaded) return;
  const rect = canvas.getBoundingClientRect();
  const mx = rect.width / 2;
  const my = rect.height / 2;
  const before = screenToImage(mx, my);
  zoom = clamp(zoom * 1.2, ZOOM_MIN, ZOOM_MAX);
  panX = mx - before.x * zoom;
  panY = my - before.y * zoom;
  draw();
});

zoomOutBtn?.addEventListener("click", () => {
  if (!imgLoaded) return;
  const rect = canvas.getBoundingClientRect();
  const mx = rect.width / 2;
  const my = rect.height / 2;
  const before = screenToImage(mx, my);
  zoom = clamp(zoom / 1.2, ZOOM_MIN, ZOOM_MAX);
  panX = mx - before.x * zoom;
  panY = my - before.y * zoom;
  draw();
});

fitBtn?.addEventListener("click", fitToScreen);
resetViewBtn?.addEventListener("click", resetView);

openBtn.onclick = () => fileInput.click();
fileInput.onchange = async () => {
  const f = fileInput.files[0];
  if (!f) return;

  const url = URL.createObjectURL(f);
  img.onload = () => {
    imgLoaded = true;
    A = B = null;
    kmText.textContent = "— km";
    pxText.textContent = "— px";
    fitToScreen();
  };
  img.src = url;
};

clearBtn.onclick = () => {
  A = B = null;
  kmText.textContent = "— km";
  pxText.textContent = "— px";
  draw();
};
