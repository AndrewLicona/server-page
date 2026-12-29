# server-page

Documentación de un **Acer Aspire 3 A314-31 reconvertido en servidor doméstico**:
hardware, arquitectura y métricas en tiempo real, con una portada 3D del propio
equipo.

**Web publicada:** <https://miserverlab.xyz>

| Escritorio | Móvil |
| --- | --- |
| ![Portada en escritorio con las métricas en la pantalla del portátil](docs/preview-escritorio.png) | ![Portada en móvil](docs/preview-movil.png) |

## El servidor

| | |
| --- | --- |
| Equipo | Acer Aspire 3 A314-31 |
| Procesador | Intel Celeron N3350, 2 núcleos |
| Memoria | 4 GB |
| Sistema | Ubuntu Server 24.04 LTS |
| Publicación | Docker, Dokploy y túnel de Cloudflare |

## Arquitectura

```mermaid
flowchart LR
  V["Visitante"] --> C["Cloudflare<br/>miserverlab.xyz"]
  C -->|"túnel"| N["nginx<br/>puerto 8080"]
  N -->|"/"| W["Web estática"]
  N -->|"/api"| F["FastAPI<br/>red interna, 8000"]
  F --> P["psutil<br/>/proc del host"]
```

El backend no publica ningún puerto en el host: solo se llega a él a través de
nginx, por la red interna de Docker Compose.

## Qué hay dentro

- **Portada 3D guiada por el scroll** — escena en three.js: la cámara encuadra
  el modelo calculando su silueta exacta, la tapa se abre al avanzar y unos
  puntos marcan CPU, RAM, disco y red sobre la base. La composición cambia
  según la orientación: en horizontal el texto ocupa la columna izquierda y el
  modelo la derecha; en vertical el texto va arriba y el modelo debajo.
- **Métricas en vivo** — CPU, memoria, disco y uptime los publica FastAPI y se
  refrescan cada 3 s. Se ven a la vez en la pantalla del 3D y en la sección de
  gráficas, alimentados por un único `fetch` compartido. Si el
  backend no responde, la pantalla deja de mostrar cifras y las tarjetas avisan
  de que es el último dato recibido.
- **Secciones** — métricas, hardware, arquitectura, stack y proyecto,
  todas sobre el mismo marco (`Section.jsx`) y responsive.
- **Alternativas** — sin WebGL se muestra una imagen del portátil; con movimiento
  reducido, la escena queda fija y con la pantalla encendida.
- **Sin dependencias externas en tiempo de ejecución** — no hay HDR remotos ni
  fuentes externas: el entorno 3D se genera en local con `Lightformer`, así que
  la portada se ve igual sin conexión.

## Stack

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19 + Vite 7 + Tailwind CSS 4 |
| 3D | three.js 0.180 + @react-three/fiber 9 + @react-three/drei 10 |
| Gráficas | Recharts 2 |
| Iconos | lucide-react |
| Backend | FastAPI + psutil (métricas del sistema) |
| Despliegue | Docker + nginx, con Dokploy (un push a `main` = despliegue) |

## Puesta en marcha

### 1. Frontend

```bash
npm install
npm run dev        # http://127.0.0.1:5173
```

### 2. Backend

El proxy de Vite manda `/api` a `http://127.0.0.1:8001` (ver
`vite.config.js`), así que en desarrollo el backend tiene que escuchar en el
**8001**:

```bash
# Opción A: con Docker (publica el 8001 solo en local)
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build backend

# Opción B: con uvicorn en local
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

Comprobación: `curl http://127.0.0.1:8001/api/metrics`

### 3. Otros comandos

```bash
npm run build      # genera dist/
npm run lint       # ESLint
npm run preview    # sirve dist/ en local
```

## Estructura

```
server-page/
├── backend/                     API de métricas
│   ├── app/main.py              endpoints + lectura con psutil
│   └── Dockerfile
├── docs/                        capturas de este README
├── public/
│   ├── models/laptop.glb        modelo 3D del portátil
│   ├── laptop-poster.webp       portada estática si no hay WebGL
│   ├── og.png                   imagen al compartir (tools/render-turntable.mjs)
│   └── laptop.webp              foto de referencia del equipo
├── src/
│   ├── components/
│   │   ├── three/               escena 3D
│   │   │   ├── choreography.js      cámara, rig y tapa en una sola curva
│   │   │   ├── Scene.jsx            luces, encuadre y coreografía
│   │   │   ├── Laptop.jsx           tapa, pantalla viva y LED de estado
│   │   │   ├── useLaptopParts.js    separa base/tapa y monta el panel del LCD
│   │   │   ├── screenPanel.js       rectángulo del LCD
│   │   │   ├── ScreenTexture.js     dashboard dibujado en canvas
│   │   │   ├── laptopMaterials.js   materiales reales del equipo
│   │   │   └── LaptopCanvas.jsx     lienzo y calidad adaptativa
│   │   ├── ScrollStory.jsx      portada con scroll y capas de texto
│   │   ├── Nav.jsx              sección activa, estado en línea y menú móvil
│   │   ├── Section.jsx          marco común de las secciones
│   │   ├── Metrics.jsx          métricas en vivo
│   │   ├── MetricsChart.jsx     gráfica (Recharts, en su propio paquete)
│   │   ├── Specs.jsx            hardware
│   │   ├── Architecture.jsx     recorrido de una petición
│   │   ├── TechStack.jsx        software instalado
│   │   └── ProjectPurpose.jsx   motivación y uso
│   ├── hooks/useDeviceProfile.js  calidad según el dispositivo
│   ├── store/serverStore.js       estado de métricas compartido
│   └── styles/index.css           colores y estilos base
├── tools/                       generación de la imagen para redes
├── Dockerfile                    build multi-stage + nginx
├── docker-compose.yml           producción
├── docker-compose.dev.yml       publica el backend en local
└── nginx.conf                    sirve dist/ y hace proxy a /api
```

## Endpoints del backend

| Ruta | Respuesta |
| --- | --- |
| `GET /api/metrics` | `{cpu, memory, disk, uptime}` — se refresca cada 3 s |
| `GET /health` | `{status: "ok"}` |

## Cómo está montado el 3D

- **`choreography.js`** — una sola curva gobierna todo el recorrido: la pose de
  la cámara, el giro del rig y **el ángulo de la tapa**. La tapa empieza a
  medio cerrar y se abre al hacer scroll, con un respiro mínimo
  proporcional a la carga de CPU.
- **`Scene.jsx`** — luces y encuadre. La distancia de cámara no es un número
  fijo: se calcula sobre las ocho esquinas reales del modelo, de modo que el
  portátil se ve entero y del mismo tamaño en un móvil que en un monitor 4K.
- **`useLaptopParts.js`** — separa base y tapa del GLB, calcula la bisagra y
  monta el panel de pantalla.
- **`ScreenTexture.js`** — dibuja el dashboard en un canvas 2D (1280×728, la
  proporción real del LCD) y lo sube como textura.
- **`laptopMaterials.js`** — materiales y colores reales del equipo, con mapas
  de metal cepillado.

Los textos y el indicador de scroll se actualizan **sin re-renderizar React**:
el progreso del scroll viaja por una `ref` y se lee dentro de `useFrame`.

### La pantalla, dentro de la pantalla

Los UV de la malla `display` del GLB son degenerados, así que el dashboard no
se puede mapear encima. En lugar de inventar un panel plano se localiza el
**rectángulo del LCD**: el triángulo más grande de la malla `display` es su
superficie útil, y sus vértices son las cuatro esquinas reales de la pantalla.
El panel se construye con esos mismos vértices, con la inclinación (15,7°) y
el marco originales, y el dashboard queda literalmente dentro.

### El modelo 3D

`public/models/laptop.glb` es un portátil low-poly con las piezas separadas por
materiales (`case`, `display`, `bezel`, `keyboard`, `touchpad`, `ports`,
`ethernet_port`, `holes`). Los nombres de nodo llegan saneados por el
cargador de glTF (`Cube.001_3` → `Cube_001_3`), así que la tapa se localiza
por jerarquía y no por nombre.

## Despliegue

```bash
docker compose up -d --build   # frontend en :8080; el backend queda interno
```

- `Dockerfile` — build multi-stage: Node 22 compila `dist/` y nginx lo sirve.
- `nginx.conf` — SPA con fallback (`try_files`) y proxy `/api/` → `backend:8000`.
  Los archivos que no existen devuelven 404, para que Cloudflare no guarde la
  página HTML en caché como si fuera una imagen.
- **Dokploy** — el repositorio es la fuente de verdad: cada push a `main`
  reconstruye la imagen y publica el sitio. No hay que tocar el pipeline.

### Imágenes en caché

Cloudflare guarda las imágenes unas horas. Al cambiar `og.png` o
`laptop-poster.webp` hay que subir el número de versión de su dirección (`?v=3`)
en `index.html`, `Specs.jsx` y `ScrollStory.jsx`.

La imagen para redes se genera con el servidor de desarrollo en marcha. El
script usa la ruta de Chrome en Windows:

```bash
ORIGIN=http://127.0.0.1:5173 node tools/render-turntable.mjs --w=1200 --h=630 --overlay=og --out=public/og.png
```

## Limitaciones conocidas

- **El disco es el de la partición donde Docker guarda sus datos.** CPU, memoria y
  tiempo encendido son los del equipo, porque `docker-compose.yml` monta el
  `/proc` del host en solo lectura.
- **El historial no se guarda**: la gráfica empieza de cero en cada visita y
  conserva las últimas 40 muestras (unos dos minutos).
- `npm run deploy` y `npm run deploy-server` son el despliegue manual anterior a
  Dokploy; el habitual es el push a `main`.

## Créditos

- **Modelo 3D**: [Laptop](https://sketchfab.com/3d-models/laptop-676e365f61f544e9a0236b7519e1bc90)
  de [GeniusPilot2016](https://sketchfab.com/GeniusPilot2016), bajo licencia
  [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). Los colores y los
  materiales se recolorean con los del equipo real.
- **Iconos**: [Lucide](https://lucide.dev/), licencia ISC.
