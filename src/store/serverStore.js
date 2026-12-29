/**
 * Store compartido del estado del servidor.
 *
 * Antes cada componente hacía su propio fetch: Metrics.jsx poleaba /api/metrics
 * cada 3s. Esto centraliza el endpoint en un único timer, de modo que la
 * pantalla del portátil en 3D y los paneles 2D leen exactamente los mismos
 * datos sin duplicar tráfico contra la API.
 */
import { useSyncExternalStore } from "react";

const POLL_METRICS_MS = 3000;
const POLL_STATUS_MS = 30000;
const MAX_POINTS = 40;

const initialState = {
  metrics: null,
  history: [],
  services: null,
  connected: false,
  error: null,
  updatedAt: null,
};

let state = initialState;
const listeners = new Set();

let metricsTimer = null;
let statusTimer = null;
let inFlight = false;

function emit(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stop();
  };
}

/** La referencia de `state` solo cambia cuando hay datos nuevos, así que
 *  `useSyncExternalStore` no entra en bucle de re-render. */
function getSnapshot() {
  return state;
}

async function fetchMetrics() {
  if (inFlight) return;
  inFlight = true;
  try {
    const response = await fetch("/api/metrics", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const metrics = await response.json();
    const history = [
      ...state.history,
      { ...metrics, t: Date.now() },
    ].slice(-MAX_POINTS);
    emit({ metrics, history, connected: true, error: null, updatedAt: Date.now() });
  } catch (error) {
    emit({ connected: false, error: error.message });
  } finally {
    inFlight = false;
  }
}

/** Estado de los servicios publicados. Si no responde queda en `null`
 *  ("sin datos"): nunca damos por bueno un estado que no se ha comprobado. */
async function fetchStatus() {
  try {
    const response = await fetch("/api/status", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { services } = await response.json();
    emit({ services });
  } catch {
    emit({ services: null });
  }
}

function startPolling() {
  fetchMetrics();
  fetchStatus();
  metricsTimer = setInterval(fetchMetrics, POLL_METRICS_MS);
  statusTimer = setInterval(fetchStatus, POLL_STATUS_MS);
}

function stopPolling() {
  clearInterval(metricsTimer);
  clearInterval(statusTimer);
  metricsTimer = null;
  statusTimer = null;
}

function start() {
  startPolling();

  // No tiene sentido interrogar al servidor desde una pestaña oculta.
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", handleVisibility);
  }
}

function stop() {
  stopPolling();
  if (typeof document !== "undefined") {
    document.removeEventListener("visibilitychange", handleVisibility);
  }
}

function handleVisibility() {
  stopPolling();
  if (document.hidden) return;

  // Al volver a la pestaña recuperamos el estado de inmediato.
  startPolling();
}

/**
 * Suscripción reactiva a los datos del servidor.
 * Devuelve siempre el mismo objeto mientras no haya cambios.
 */
export function useServerStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
