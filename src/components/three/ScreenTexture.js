import * as THREE from "three";

/**
 * Textura dinámica para la pantalla del portátil.
 *
 * La malla `display` del GLB llega con un material negro sin mapa, así que la
 * pantalla "apagada" es un rectángulo negro. Le inyectamos una CanvasTexture
 * que redibujamos con los datos reales que publica el backend.
 *
 * Se dibuja sobre un canvas 2D y se sube como textura del material, en lugar
 * de usar un shader: así podemos pintar texto, barras y sparklines con total
 * libertad sin escribir GLSL, y el coste por frame es despreciable porque solo
 * se redibuja cuando llegan datos nuevos (cada 3 s).
 *
 * El lienzo usa la proporción real del LCD del modelo (1280x728) para que
 * el contenido no se deforme al proyectarlo sobre la pantalla.
 */

const WIDTH = 1280;
const HEIGHT = 728;

const COLORS = {
  bg: "#04070f",
  panel: "#0b1220",
  panelAlt: "#1a2740",
  border: "#1e293b",
  text: "#e2e8f0",
  muted: "#64748b",
  label: "#94a3b8",
  blue: "#60a5fa",
  cyan: "#22d3ee",
  green: "#34d399",
  amber: "#fbbf24",
  red: "#f87171",
};

const MONO = "ui-monospace, 'Cascadia Code', Consolas, monospace";

export function createScreenTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  // La pantalla se ve mucho más pequeña que el lienzo: sin mipmaps el texto
  // parpadea y se rompe al reducirlo.
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;

  return { canvas, ctx, texture };
}

/** Rectángulo redondeado (con reserva para navegadores sin roundRect). */
function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, width, height, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function loadLevel(value) {
  if (value == null) return COLORS.cyan;
  if (value > 80) return COLORS.red;
  if (value > 60) return COLORS.amber;
  return COLORS.cyan;
}

function drawBar(ctx, x, y, width, height, percent, color) {
  roundRect(ctx, x, y, width, height, height / 2);
  ctx.fillStyle = COLORS.panelAlt;
  ctx.fill();

  const filled = Math.max(0, Math.min(100, percent)) / 100;
  if (filled > 0) {
    roundRect(ctx, x, y, Math.max(height, width * filled), height, height / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function drawSparkline(ctx, x, y, width, height, values, color) {
  if (values.length < 2) return;

  const step = width / Math.max(1, values.length - 1);
  ctx.beginPath();
  values.forEach((value, index) => {
    const px = x + index * step;
    const py = y + height - (Math.max(0, Math.min(100, value)) / 100) * height;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.lineTo(x + (values.length - 1) * step, y + height);
  ctx.lineTo(x, y + height);
  ctx.closePath();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;
}

function formatUptime(seconds) {
  if (!seconds) return "--";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function drawPanel(ctx, x, y, width, height) {
  roundRect(ctx, x, y, width, height, 20);
  ctx.fillStyle = COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawDot(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawBoot(ctx) {
  ctx.fillStyle = COLORS.cyan;
  ctx.font = `bold 68px ${MONO}`;
  ctx.fillText("> arrancando...", 72, 220);
  ctx.fillStyle = COLORS.muted;
  ctx.font = `46px ${MONO}`;
  ctx.fillText("$ docker compose up -d", 72, 330);
  ctx.fillStyle = COLORS.green;
  ctx.fillRect(72, 416, 28, 50);
}

/**
 * Redibuja el contenido de la pantalla.
 *
 * En la página la pantalla mide entre 250 y 500 px de ancho, menos de la mitad
 * que este lienzo: por eso hay pocos datos y ningún texto baja de 36 px.
 *
 * Solo se pinta lo que ha respondido el backend. Sin conexión no hay cifras
 * (serían las últimas recibidas, no las actuales).
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {{metrics: object|null, history: Array, connected: boolean,
 *   services: Array|null, phase: string}} data
 */
export function drawScreen(ctx, data) {
  const { metrics, history, connected, services, phase } = data;
  const live = connected && metrics != null;

  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, "#081226");
  gradient.addColorStop(1, COLORS.bg);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  if (phase === "boot") {
    drawBoot(ctx);
    return;
  }

  // ---- Cabecera -----------------------------------------------------------
  ctx.fillStyle = COLORS.cyan;
  ctx.font = `bold 50px ${MONO}`;
  ctx.fillText("server-page", 36, 30);

  const statusColor = live ? COLORS.green : COLORS.amber;
  const statusText = live ? "en línea" : "sin conexión";
  ctx.font = `40px ${MONO}`;
  ctx.textAlign = "right";
  ctx.fillStyle = statusColor;
  ctx.fillText(statusText, WIDTH - 36, 36);
  drawDot(ctx, WIDTH - 66 - ctx.measureText(statusText).width, 57, 13, statusColor);
  ctx.textAlign = "left";

  // ---- Métricas ------------------------------------------------------------
  const tiles = [
    { label: "CPU", value: metrics?.cpu },
    { label: "RAM", value: metrics?.memory },
    { label: "DISCO", value: metrics?.disk },
  ];
  const tileWidth = 386;
  tiles.forEach((tile, index) => {
    const value = live ? (tile.value ?? 0) : null;
    const color = live ? loadLevel(value) : COLORS.muted;
    const x = 36 + index * (tileWidth + 25);
    const y = 116;
    const height = 266;

    drawPanel(ctx, x, y, tileWidth, height);
    ctx.fillStyle = COLORS.label;
    ctx.font = `40px ${MONO}`;
    ctx.fillText(tile.label, x + 28, y + 26);
    ctx.fillStyle = color;
    ctx.font = `bold 112px ${MONO}`;
    ctx.fillText(live ? `${Math.round(value)}%` : "--", x + 24, y + 84);
    drawBar(ctx, x + 28, y + height - 48, tileWidth - 56, 22, value ?? 0, color);
  });

  // ---- Historial de CPU y tiempo encendido ----------------------------------
  const rowY = 406;
  const rowH = 288;
  drawPanel(ctx, 36, rowY, 592, rowH);
  ctx.fillStyle = COLORS.label;
  ctx.font = `36px ${MONO}`;
  ctx.fillText("CPU", 64, rowY + 24);
  ctx.textAlign = "right";
  ctx.fillStyle = COLORS.text;
  ctx.font = `bold 40px ${MONO}`;
  ctx.fillText(live ? `up ${formatUptime(metrics.uptime)}` : "--", 600, rowY + 22);
  ctx.textAlign = "left";
  drawSparkline(
    ctx, 64, rowY + 86, 536, rowH - 114,
    history.map((point) => point.cpu ?? 0),
    live ? COLORS.blue : COLORS.muted
  );

  // ---- Servicios publicados --------------------------------------------------
  drawPanel(ctx, 652, rowY, 592, rowH);
  const known = live && services?.length ? services : null;
  if (!known) {
    ctx.fillStyle = COLORS.label;
    ctx.font = `36px ${MONO}`;
    ctx.fillText("servicios", 680, rowY + 24);
    ctx.fillText("sin datos", 680, rowY + 86);
    return;
  }
  known.slice(0, 4).forEach((service, index) => {
    const y = rowY + 26 + index * 62;
    drawDot(ctx, 694, y + 20, 12, service.online ? COLORS.green : COLORS.red);
    ctx.fillStyle = service.online ? COLORS.text : COLORS.label;
    ctx.font = `38px ${MONO}`;
    ctx.fillText(service.name, 726, y, 490);
  });
}
