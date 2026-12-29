/**
 * Captura frames de la escena giratoria con el protocolo de DevTools de
 * Chrome (sin dependencias extra) y opcionalmente los codifica con ffmpeg.
 *
 * Uso:
 *   node tools/render-turntable.mjs --w=1200 --h=630 --overlay=og --out=public/og.png
 *   node tools/render-turntable.mjs --w=1080 --h=1080 --overlay=mark --frames=120 \
 *        --out=docs/turntable --video
 */
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import path from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FFMPEG = "C:\\ffmpeg\\bin\\ffmpeg.exe";
const ORIGIN = process.env.ORIGIN || "http://127.0.0.1:5174";

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value = "true"] = arg.replace(/^--/, "").split("=");
    return [key, value];
  })
);

const WIDTH = Number(args.w || 1200);
const HEIGHT = Number(args.h || 630);
const OVERLAY = args.overlay || "none";
const FRAMES = Number(args.frames || 1);
const FPS = Number(args.fps || 24);
const OUT = args.out || "public/og.png";
const WANT_VIDEO = args.video === "true";
const PORT = 9400 + Math.floor(Math.random() * 200);

const frameDir = path.join(
  path.dirname(OUT),
  `.frames-${path.basename(OUT, path.extname(OUT))}`
);
mkdirSync(frameDir, { recursive: true });

const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${path.join(process.env.TEMP || ".", `chrome-turntable-${PORT}`)}`,
    "about:blank",
  ],
  { stdio: "ignore" }
);

process.on("exit", () => {
  try {
    chrome.kill();
  } catch {}
});

for (let i = 0; i < 80; i++) {
  try {
    const response = await fetch(`http://127.0.0.1:${PORT}/json/version`);
    if (response.ok) break;
  } catch {}
  await sleep(500);
}

const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const page = targets.find((t) => t.type === "page");
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.onopen = resolve;
  socket.onerror = reject;
});

let id = 0;
const pending = new Map();
socket.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    message.error
      ? reject(new Error(JSON.stringify(message.error)))
      : resolve(message.result);
  }
};

const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const messageId = ++id;
    pending.set(messageId, { resolve, reject });
    socket.send(JSON.stringify({ id: messageId, method, params }));
  });

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: WIDTH,
  height: HEIGHT,
  deviceScaleFactor: 1,
  mobile: false,
});

const url = `${ORIGIN}${args.page || "/tools/turntable.html"}?w=${WIDTH}&h=${HEIGHT}&overlay=${OVERLAY}`;
await send("Page.navigate", { url });

// La escena avisa por window.__ready cuando el modelo ya está cargado.
let ready = false;
for (let i = 0; i < 80; i++) {
  const { result } = await send("Runtime.evaluate", {
    expression: "window.__ready === true",
    returnByValue: true,
  });
  if (result.value) {
    ready = true;
    break;
  }
  await sleep(500);
}
if (!ready) {
  console.error("La escena no llegó a estar lista");
  process.exit(1);
}

// Algunas páginas (por ejemplo la tarjeta del favicon) son estáticas y no
// tienen control de giro.
const hasSetFrame = await send("Runtime.evaluate", {
  expression: "typeof window.setFrame === 'function'",
  returnByValue: true,
});

for (let frame = 0; frame < FRAMES; frame++) {
  const t = FRAMES === 1 ? 0.12 : frame / (FRAMES - 1);
  if (hasSetFrame.result.value) {
    await send("Runtime.evaluate", {
      expression: `new Promise((resolve) => { window.setFrame(${t}); requestAnimationFrame(() => requestAnimationFrame(resolve)); })`,
      awaitPromise: true,
      returnByValue: true,
    });
  }

  const shot = await send("Page.captureScreenshot", { format: "png" });
  const file = path.join(frameDir, `frame_${String(frame).padStart(4, "0")}.png`);
  writeFileSync(file, Buffer.from(shot.data, "base64"));
  if (frame % 12 === 0) console.log(`  frame ${frame + 1}/${FRAMES}`);
}

socket.close();
chrome.kill();

if (FRAMES === 1) {
  // Una sola imagen: se copia directamente al destino.
  const source = path.join(frameDir, "frame_0000.png");
  writeFileSync(OUT, readFileSync(source));
  console.log(`OK ${OUT}`);
} else {
  const mp4 = OUT.endsWith(".mp4") ? OUT : `${OUT}.mp4`;
  execFileSync(
    FFMPEG,
    [
      "-y",
      "-framerate",
      String(FPS),
      "-i",
      path.join(frameDir, "frame_%04d.png"),
      "-vf",
      `scale=${WIDTH}:${HEIGHT}:flags=lanczos,format=yuv420p`,
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "20",
      "-movflags",
      "+faststart",
      mp4,
    ],
    { stdio: "ignore" }
  );
  console.log(`OK ${mp4}`);

  // GIF reducido, por si se comparte donde no se admite vídeo.
  const gif = `${OUT}.gif`;
  execFileSync(
    FFMPEG,
    [
      "-y",
      "-framerate",
      String(Math.min(FPS, 20)),
      "-i",
      path.join(frameDir, "frame_%04d.png"),
      "-vf",
      `scale=${Math.round(WIDTH * 0.55)}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer`,
      gif,
    ],
    { stdio: "ignore" }
  );
  console.log(`OK ${gif}`);
}

rmSync(frameDir, { recursive: true, force: true });
