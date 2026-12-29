import { useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useAcerTextures, styleLaptopMesh } from "./laptopMaterials";
import { buildScreenPanel } from "./screenPanel";

/**
 * Cuánto sube el borde superior de la tapa cuando esta se cierra un poco.
 *
 * Al girar la tapa hacia delante el borde superior se endereza y sube unos
 * centímetros. Reservamos esa altura en el encuadre para que la cámara no lo
 * recorte en los fotogramas donde la tapa está a medio cerrar.
 */
const LID_LIFT = 0.035;

/**
 * Prepara las piezas del GLB para poder animarlas por separado.
 *
 * El archivo exportado desde Sketchfab agrupa la tapa (marco, bisel y
 * pantalla) bajo un nodo con su propia matriz, mientras que el resto forma la
 * base. Para poder abrir y cerrar la tapa necesitamos dos grupos:
 *
 *  1. Cocemos la matriz de mundo directamente en la geometría (`applyMatrix4`).
 *     Así cada pieza queda en coordenadas de mundo y queda libre de jerarquía.
 *  2. Recreamos mallas nuevas con geometría y material clonados, en vez de
 *     reutilizar las del GLTF. Esto es obligatorio por dos razones: `useGLTF`
 *     cachea el objeto y comparte materiales entre instancias (si modificamos
 *     el material de la pantalla la contaminaríamos en todas partes), y
 *     queremos poder sustituir la pantalla por una textura viva.
 *
 * Nota sobre los nombres: el cargador de glTF sanea los nombres de nodo y
 * cambia los caracteres reservados (el punto entre otros) por "_", así que
 * "Cube.001_3" llega como "Cube_001_3". Por eso la tapa se localiza por su
 * jerarquía (la pantalla y sus hermanos) y no por el nombre del nodo.
 */
export function useLaptopParts() {
  const gltf = useGLTF("/models/laptop.glb");
  const textures = useAcerTextures();

  const parts = useMemo(() => {
    const root = gltf.scene;
    root.updateMatrixWorld(true);

    const countMeshes = (rootNode) => {
      let count = 0;
      rootNode.traverse((child) => {
        if (child.isMesh) count += 1;
      });
      return count;
    };

    // --- Localizamos el grupo de la tapa ------------------------------------
    // La pantalla es la pieza que no puede faltar: el grupo que la contiene
    // junto con el bisel y la carcasa exterior es la tapa.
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

    // Plan B: si el material no llegara con nombre, buscamos el nodo que
    // contiene la malla de la pantalla por su posición en la jerarquía.
    if (!lidRoot) {
      root.traverse((object) => {
        if (!lidRoot && /^Cube_001/.test(object.name)) lidRoot = object;
      });
    }

    const belongsToLid = (object) => {
      let current = object;
      while (current) {
        if (current === lidRoot) return true;
        current = current.parent;
      }
      return false;
    };

    // --- Separamos base y tapa ---------------------------------------------
    const base = [];
    const lid = [];

    root.traverse((object) => {
      if (!object.isMesh) return;

      const geometry = object.geometry.clone();
      geometry.applyMatrix4(object.matrixWorld);

      const material = object.material.clone();
      // El original viene con doubleSided; lo conservamos para no perder caras.
      material.side = THREE.DoubleSide;
      material.needsUpdate = true;

      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = `${object.name}:${material.name}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const bucket = belongsToLid(object) ? "lid" : "base";

      // Materiales del Acer real (azul cepillado, teclado negro, etc.).
      styleLaptopMesh(mesh, bucket, textures);

      (bucket === "lid" ? lid : base).push(mesh);
    });

    // --- Geometría de la pantalla ------------------------------------------
    let display = null;
    for (const mesh of lid) {
      if (mesh.material.name === "display") display = mesh;
    }

    // --- Cajas envolvente ---------------------------------------------------
    const bounds = new THREE.Box3();
    const lidBounds = new THREE.Box3();
    const baseBounds = new THREE.Box3();
    base.forEach((mesh) => {
      bounds.expandByObject(mesh);
      baseBounds.expandByObject(mesh);
    });
    lid.forEach((mesh) => {
      lidBounds.expandByObject(mesh);
      bounds.expandByObject(mesh);
    });

    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());

    // --- Esquinas del modelo ------------------------------------------------
    // Las 8 esquinas de la caja envolvente, en el marco del rig (origen en el
    // centro del portátil). La cámara las usa para calcular a qué distancia
    // encuadrar el modelo, sea cual sea su giro.
    //
    // Las esquinas de arriba se levantan un poco: al cerrar la tapa su borde
    // superior sube (al enderezarse), y sin esta holgura la cámara podría
    // cortarlo en los fotogramas donde la tapa está a medio cerrar.
    const corners = [];
    for (const x of [bounds.min.x, bounds.max.x]) {
      for (const y of [bounds.min.y, bounds.max.y]) {
        for (const z of [bounds.min.z, bounds.max.z]) {
          const corner = new THREE.Vector3(x, y, z).sub(center);
          if (corner.y > 0) corner.y += LID_LIFT;
          corners.push(corner);
        }
      }
    }

    // --- Panel de pantalla --------------------------------------------------
    // La malla original no admite texturas (UV degenerados), asi que creamos
    // un panel propio cuyas esquinas son las del LCD: el dashboard queda
    // literalmente dentro de la pantalla del modelo.
    let screenPanel = null;
    if (display) {
      screenPanel = buildScreenPanel(display);
      if (screenPanel) lid.push(screenPanel);
    }

    // --- Bisagra ------------------------------------------------------------
    // La tapa del GLB es una placa inclinada hacia atrás que arranca en el
    // borde trasero del teclado. Girando ese borde hacia delante (rotación
    // negativa en X) la pantalla cae sobre el teclado, como en un portátil
    // real. El ángulo de cierre sale de la geometría: 101 grados.
    const hinge = new THREE.Vector3(
      (lidBounds.min.x + lidBounds.max.x) / 2,
      lidBounds.min.y,
      lidBounds.min.z
    );

    // Altura del suelo en el marco del rig: la cara inferior de la base.
    const floorY = baseBounds.min.y - center.y;

    return {
      base,
      lid,
      display,
      screenPanel,
      bounds,
      baseBounds,
      lidBounds,
      size,
      center,
      corners,
      hinge,
      floorY,
    };
  }, [gltf, textures]);

  useEffect(() => {
    return () => {
      parts.base.forEach((mesh) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      parts.lid.forEach((mesh) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
    };
  }, [parts]);
  return parts;
}

useGLTF.preload("/models/laptop.glb");
