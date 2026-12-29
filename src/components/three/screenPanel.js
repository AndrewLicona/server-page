import * as THREE from "three";

/**
 * Geometría de la pantalla del portátil.
 *
 * Vive en su propio módulo porque lo usan dos sitios: la escena de la web y
 * la herramienta de render (`tools/turntable.js`) que genera la imagen de
 * preview y el vídeo giratorio. Así la imagen que se comparte en redes sale
 * de exactamente la misma geometría que ve el visitante, sin duplicar la
 * lógica que luego se desincroniza.
 */

/**
 * Normal dominante de una malla (suma de las normales de sus vértices).
 */
export function dominantNormal(geometry) {
  const attribute = geometry.getAttribute("normal");
  const normal = new THREE.Vector3();
  if (!attribute) return normal.set(0, 1, 0);

  for (let i = 0; i < attribute.count; i++) {
    normal.x += attribute.getX(i);
    normal.y += attribute.getY(i);
    normal.z += attribute.getZ(i);
  }
  if (normal.lengthSq() < 1e-9) normal.set(0, 1, 0);
  return normal.normalize();
}

/**
 * Localiza las cuatro esquinas del LCD: la zona visible de la pantalla.
 *
 * En el GLB la malla `display` es el cristal de la pantalla y la malla `bezel`
 * es el marco que la rodea. Entre las dos dejan un hueco exacto: el rectángulo
 * del LCD, que es la única parte de la malla con superficie (el resto es el
 * perfil curvo del bisel, formado por triángulos minúsculos). Por eso se
 * busca el triángulo más grande: sus vértices son las esquinas de la pantalla.
 *
 * Devuelve las esquinas ordenadas como lo ve el usuario: abajo-izquierda,
 * abajo-derecha, arriba-derecha, arriba-izquierda.
 */
export function findLcdCorners(displayMesh) {
  const geometry = displayMesh.geometry;
  const position = geometry.getAttribute("position");
  const index = geometry.index;
  if (!position || !index) return null;

  const readVertex = (i) => new THREE.Vector3().fromBufferAttribute(position, i);

  // --- Triángulos de la malla ------------------------------------------------
  const triangles = [];
  let maxArea = 0;
  for (let i = 0; i < index.count; i += 3) {
    const a = readVertex(index.getX(i));
    const b = readVertex(index.getX(i + 1));
    const c = readVertex(index.getX(i + 2));
    const area = new THREE.Vector3()
      .subVectors(b, a)
      .cross(new THREE.Vector3().subVectors(c, a))
      .length() / 2;
    triangles.push({
      ids: [index.getX(i), index.getX(i + 1), index.getX(i + 2)],
      area,
    });
    if (area > maxArea) maxArea = area;
  }
  if (!(maxArea > 0.01)) return null;

  const ids = new Set();
  triangles.forEach((triangle) => {
    if (triangle.area > maxArea * 0.5) {
      triangle.ids.forEach((id) => ids.add(id));
    }
  });
  if (ids.size !== 4) return null;

  const points = [...ids].map(readVertex);

  // --- Ejes de la pantalla -------------------------------------------------
  // La pantalla mira hacia el frente (-Z): lo que ve el usuario está en ese
  // lado, de modo que su "derecha" es el eje -X del mundo.
  const normal = dominantNormal(geometry);
  if (normal.z > 0) normal.negate();

  const up = new THREE.Vector3(0, 1, 0);
  up.addScaledVector(normal, -up.dot(normal));
  if (up.lengthSq() < 1e-9) return null;
  up.normalize();

  const right = new THREE.Vector3()
    .crossVectors(normal.clone().negate(), up)
    .normalize();

  const projected = points
    .map((point) => ({ point, r: point.dot(right), u: point.dot(up) }))
    .sort((a, b) => a.u - b.u);

  const bottom = projected.slice(0, 2).sort((a, b) => a.r - b.r);
  const top = projected.slice(2).sort((a, b) => a.r - b.r);

  // --- Validación: tiene que ser un rectángulo plausible -------------------
  const width = bottom[1].r - bottom[0].r;
  const height = top[0].u - bottom[0].u;
  if (!(width > 0.05) || !(height > 0.05)) return null;
  if (Math.abs(top[1].r - top[0].r - width) > width * 0.2) return null;
  if (Math.abs(top[0].u - top[1].u) > height * 0.2) return null;

  return {
    corners: [bottom[0].point, bottom[1].point, top[1].point, top[0].point],
    width,
    height,
    normal,
  };
}

/**
 * Panel de la pantalla: un quad exacto sobre el rectángulo del LCD.
 *
 * Los UV de la malla original son degenerados (todas las caras tienen area
 * cero en espacio UV), por lo que no se puede mapear ninguna textura encima:
 * el dashboard aparecia deformado y fuera de sitio. En su lugar creamos un
 * rectangulo propio, con UV limpias, cuyas esquinas son las del propio LCD.
 * Asi el dashboard queda literalmente sobre la pantalla del modelo, dentro del
 * marco, y no flotando delante.
 */
export function buildScreenPanel(displayMesh) {
  const lcd = findLcdCorners(displayMesh);
  if (!lcd) return null;

  const { corners, width, height, normal } = lcd;

  // Centro del LCD y un pequeño reborde para que el marco lo recorte.
  const center = new THREE.Vector3();
  corners.forEach((corner) => center.add(corner));
  center.divideScalar(corners.length);

  const inset = 0.996;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      corners
        .map((corner) => {
          const point = corner
            .clone()
            .sub(center)
            .multiplyScalar(inset)
            .add(center)
            .addScaledVector(normal, 0.0012);
          return [point.x, point.y, point.z];
        })
        .flat(),
      3
    )
  );
  geometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.computeVertexNormals();

  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 1,
    toneMapped: false,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const panel = new THREE.Mesh(geometry, material);
  panel.name = "screen-panel";
  panel.renderOrder = 2;
  panel.userData.screenSize = { width, height };
  return panel;
}
