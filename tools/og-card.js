/**
 * Tarjeta de preview para redes: el favicon del sitio (server.svg) rasterizado
 * sobre el fondo de marca.
 *
 * LinkedIn no renderiza SVG en la tarjeta de un enlace: para `og:image` hace
 * falta una imagen de mapa de bits (PNG o JPEG). Por eso aquí se dibuja el
 * mismo icono del favicon, pero en un lienzo, que es lo que acaba viéndose en
 * el preview al compartir el enlace.
 */
const params = new URLSearchParams(location.search);
const WIDTH = Number(params.get("w") || 1200);
const HEIGHT = Number(params.get("h") || 630);

const canvas = document.createElement("canvas");
canvas.width = WIDTH;
canvas.height = HEIGHT;
document.body.appendChild(canvas);
const ctx = canvas.getContext("2d");

// --- Fondo -------------------------------------------------------------------
const background = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
background.addColorStop(0, "#081226");
background.addColorStop(1, "#04070f");
ctx.fillStyle = background;
ctx.fillRect(0, 0, WIDTH, HEIGHT);

// Haló de marca, como el de la portada
const glow = ctx.createRadialGradient(
  WIDTH * 0.5,
  HEIGHT * 0.5,
  0,
  WIDTH * 0.5,
  HEIGHT * 0.5,
  WIDTH * 0.45
);
glow.addColorStop(0, "rgba(34, 211, 238, 0.16)");
glow.addColorStop(1, "rgba(34, 211, 238, 0)");
ctx.fillStyle = glow;
ctx.fillRect(0, 0, WIDTH, HEIGHT);

// --- El favicon real del sitio ------------------------------------------------
const image = new Image();
image.src = "/server.svg";

await new Promise((resolve) => {
  image.onload = resolve;
  image.onerror = resolve;
});

const iconSize = Math.round(Math.min(WIDTH, HEIGHT) * 0.46);
ctx.drawImage(image, (WIDTH - iconSize) / 2, (HEIGHT - iconSize) / 2, iconSize, iconSize);

// --- Marca --------------------------------------------------------------------
ctx.textBaseline = "middle";
ctx.textAlign = "center";
ctx.fillStyle = "#e2e8f0";
ctx.font = `bold ${Math.round(WIDTH * 0.045)}px 'Segoe UI', system-ui, sans-serif`;
ctx.fillText("server-page", WIDTH / 2, HEIGHT * 0.82);

ctx.fillStyle = "#64748b";
ctx.font = `${Math.round(WIDTH * 0.021)}px 'Segoe UI', system-ui, sans-serif`;
ctx.fillText("De portátil a servidor", WIDTH / 2, HEIGHT * 0.885);

window.__ready = true;
