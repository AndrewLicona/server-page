/**
 * Render de la portada para redes: imagen de preview (Open Graph) y vídeo
 * giratorio del portátil.
 *
 * Usa exactamente la misma geometría y los mismos materiales que la web
 * (el panel de pantalla sale del módulo compartido `screenPanel.js`), así que
 * lo que se comparte es el producto real, no una maqueta aparte.
 *
 * Uso desde el navegador: /tools/turntable.html?w=1200&h=630&overlay=og
 * Controles: window.setFrame(0..1) fija el giro, window.__ready avisa de que
 * la escena está lista.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { PALETTE, styleLaptopMesh } from "../src/components/three/laptopMaterials.js";
import { buildScreenPanel } from "../src/components/three/screenPanel.js";
import { createScreenTexture, drawScreen } from "../src/components/three/ScreenTexture.js";
import brushedNormal from "../src/assets/textures/brushed-normal.png";
import brushedRoughness from "../src/assets/textures/brushed-roughness.png";

const params = new URLSearchParams(location.search);
const WIDTH = Number(params.get("w") || 1200);
const HEIGHT = Number(params.get("h") || 630);
const OVERLAY = params.get("overlay") || "none";

// --- Render ----------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(WIDTH, HEIGHT);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color("#05070f");

const camera = new THREE.PerspectiveCamera(38, WIDTH / HEIGHT, 0.1, 60);
camera.position.set(0, 0.72, -3.3);

// --- Entorno y luces (los mismos de la escena web) -------------------------
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

scene.add(new THREE.AmbientLight(0xffffff, 0.3));

const key = new THREE.DirectionalLight(0xffffff, 1.9);
key.position.set(-2.4, 3.4, -3.2);
scene.add(key);

const rim = new THREE.DirectionalLight(0xdbeafe, 0.6);
rim.position.set(3, 1.4, 2.2);
scene.add(rim);

const fill = new THREE.DirectionalLight(0xffffff, 0.2);
fill.position.set(0, -1.2, -1);
scene.add(fill);

// --- Texturas del equipo ----------------------------------------------------
const loader = new THREE.TextureLoader();
const normalMap = loader.load(brushedNormal);
const roughnessMap = loader.load(brushedRoughness);
for (const map of [normalMap, roughnessMap]) {
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = 8;
}
const textures = { normal: normalMap, roughness: roughnessMap };

// --- Carga del modelo --------------------------------------------------------
const model = new THREE.Group();
scene.add(model);

const gltf = await new GLTFLoader().loadAsync("/models/laptop.glb");
const root = gltf.scene;
root.updateMatrixWorld(true);

const countMeshes = (node) => {
  let count = 0;
  node.traverse((child) => {
    if (child.isMesh) count += 1;
  });
  return count;
};

// La tapa se localiza por jerarquía (la pantalla es la pieza que no falta).
let lidRoot = null;
root.traverse((object) => {
  if (lidRoot || !object.isMesh) return;
  if (object.material?.name !== "display") return;
  let candidate = object.parent;
  while (candidate && candidate !== root && countMeshes(candidate) < 2) {
    candidate = candidate.parent;
  }
  lidRoot = candidate && candidate !== root ? candidate : object.parent;
});

const belongsToLid = (object) => {
  let current = object;
  while (current) {
    if (current === lidRoot) return true;
    current = current.parent;
  }
  return false;
};

const bounds = new THREE.Box3();
const baseBounds = new THREE.Box3();
let display = null;

root.traverse((object) => {
  if (!object.isMesh) return;

  const geometry = object.geometry.clone();
  geometry.applyMatrix4(object.matrixWorld);

  const material = object.material.clone();
  material.side = THREE.DoubleSide;
  material.needsUpdate = true;

  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  styleLaptopMesh(mesh, belongsToLid(object) ? "lid" : "base", textures);
  model.add(mesh);

  if (material.name === "display") display = mesh;
  bounds.expandByObject(mesh);
  if (!belongsToLid(object)) baseBounds.expandByObject(mesh);
});

// --- La pantalla con el dashboard (la misma del sitio) -----------------------
const screen = createScreenTexture();
drawScreen(screen.ctx, {
  metrics: { cpu: 42, memory: 61, disk: 73, uptime: 372500 },
  history: [22, 31, 28, 44, 39, 51, 46, 38, 42, 35, 29, 42].map((cpu) => ({ cpu })),
  connected: true,
  services: ["Portafolio", "Server Page", "YouTube Dashboard", "AdGuard Home"].map(
    (name) => ({ name, online: true })
  ),
  phase: "live",
});
screen.texture.needsUpdate = true;

const panel = display ? buildScreenPanel(display) : null;
if (panel) {
  panel.material.map = screen.texture;
  panel.material.opacity = 1;
  panel.material.needsUpdate = true;
  model.add(panel);
}

// --- LED de estado ----------------------------------------------------------
const ledPosition = new THREE.Vector3(
  baseBounds.min.x + 0.05,
  baseBounds.max.y,
  baseBounds.min.z + (baseBounds.max.z - baseBounds.min.z) * 0.06
);
const led = new THREE.Mesh(
  new THREE.SphereGeometry(0.006, 16, 16),
  new THREE.MeshStandardMaterial({
    color: "#34d399",
    emissive: "#34d399",
    emissiveIntensity: 2.4,
    toneMapped: false,
  })
);
led.position.copy(ledPosition);
model.add(led);

// --- Encuadre ----------------------------------------------------------------
// Mismo criterio que la escena web: se resuelve la distancia a la que caben las
// ocho esquinas reales del modelo, giradas en el ángulo actual. Así el portátil
// entra entero en el encuadre durante toda la vuelta.
const center = bounds.getCenter(new THREE.Vector3());
model.position.set(-center.x, -center.y, -center.z);

const cornersLocal = [];
for (const x of [bounds.min.x, bounds.max.x]) {
  for (const y of [bounds.min.y, bounds.max.y]) {
    for (const z of [bounds.min.z, bounds.max.z]) {
      cornersLocal.push(new THREE.Vector3(x, y, z).sub(center));
    }
  }
}

const UP = new THREE.Vector3(0, 1, 0);
const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
const tanH = tanV * (WIDTH / HEIGHT);
const cameraDir = new THREE.Vector3(0, 0.34, -1).normalize();

// En horizontal el modelo se va a la derecha (como en la web) y el texto a la
// izquierda; en vertical se centra.
const wide = WIDTH / HEIGHT > 1.2;
const panX = wide ? 0.2 : 0;

function fitDistance(yaw) {
  const forward = cameraDir.clone().negate();
  const right = new THREE.Vector3().crossVectors(forward, UP).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();

  let need = 0;
  const v = new THREE.Vector3();
  for (const corner of cornersLocal) {
    v.copy(corner).applyAxisAngle(UP, yaw);
    const depth = v.dot(forward);
    const lateral = v.dot(right);
    const vertical = v.dot(up);
    need = Math.max(
      need,
      (lateral - depth * tanH) / (tanH * (1 - 2 * panX)),
      (-lateral - depth * tanH) / (tanH * (1 + 2 * panX)),
      (vertical - depth * tanV) / tanV,
      (-vertical - depth * tanV) / tanV
    );
  }
  return Math.max(need, 0.25) * 1.12;
}

const target = new THREE.Vector3();
const position = new THREE.Vector3();

function frame(yaw) {
  const distance = fitDistance(yaw);
  const visibleWidth = 2 * distance * tanH;

  target.set(0, 0, 0);
  position.copy(cameraDir).multiplyScalar(distance);
  // La cámara mira hacia +Z, así que la derecha de la imagen es -X: para que
  // el modelo quede a la derecha hay que mover la cámara hacia +X.
  target.x += panX * visibleWidth;
  position.x += panX * visibleWidth;
  camera.position.copy(position);
  camera.lookAt(target);
}

// --- Capa de texto ----------------------------------------------------------
const overlay = document.createElement("canvas");
overlay.width = WIDTH;
overlay.height = HEIGHT;
overlay.style.position = "absolute";
overlay.style.left = "0";
overlay.style.top = "0";
document.body.appendChild(overlay);
const ctx = overlay.getContext("2d");

function drawOverlay() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  if (OVERLAY === "none") return;

  if (OVERLAY === "og") {
    // Título con el degradado de la marca
    const gradient = ctx.createLinearGradient(64, 0, 64, 90);
    gradient.addColorStop(0, "#67e8f9");
    gradient.addColorStop(1, "#60a5fa");

    ctx.textBaseline = "top";
    ctx.fillStyle = gradient;
    ctx.font = "bold 78px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("De Portátil", 64, 150);
    ctx.fillText("a Servidor", 64, 236);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "30px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Un portátil de segunda mano", 64, 350);
    ctx.fillText("convertido en servidor doméstico", 64, 390);
    ctx.fillText("con Ubuntu y Docker.", 64, 430);

    ctx.fillStyle = "#64748b";
    ctx.font = "26px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("miserverlab.xyz", 64, 500);

    // Marca arriba a la izquierda
    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.arc(80, 92, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 30px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("server-page", 104, 78);
  }

  if (OVERLAY === "mark") {
    ctx.textBaseline = "top";
    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.arc(WIDTH / 2 - 108, HEIGHT - 78, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 34px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("server-page", WIDTH / 2 - 86, HEIGHT - 92);
  }
}

// --- Control de giro ---------------------------------------------------------
function setFrame(t) {
  const yaw = -0.55 + t * Math.PI * 2;
  model.rotation.y = yaw;
  model.rotation.x = 0;
  frame(yaw);
  renderer.render(scene, camera);
}

window.setFrame = setFrame;

drawOverlay();
setFrame(0.12);
window.__ready = true;
