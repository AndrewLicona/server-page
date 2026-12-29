import { lazy, Suspense } from "react";
import Section from "./Section";
import Services from "./Services";
import { useServerStore } from "../store/serverStore";

const formatUptime = (seconds) => {
  if (!seconds) return "—";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days} d ${hours} h`;
  if (hours > 0) return `${hours} h ${minutes} min`;
  return `${minutes} min`;
};

/** Recharts pesa cientos de KB: va en su propio paquete para no frenar la portada. */
const MetricsChart = lazy(() => import("./MetricsChart"));

export default function Metrics() {
  const { metrics, history, connected } = useServerStore();

  // Sin conexión las cifras son las últimas recibidas: hay que decirlo.
  const stale = metrics != null && !connected;

  const usage = [
    { label: "CPU", value: metrics?.cpu, bar: "bg-blue-400" },
    { label: "RAM", value: metrics?.memory, bar: "bg-pink-400" },
    { label: "Disco", value: metrics?.disk, bar: "bg-cyan-400" },
  ];

  return (
    <Section
      id="metricas"
      title="Estado del sistema"
      intro="Lo que está haciendo el servidor ahora mismo, actualizado cada 3 segundos."
      aside={
        <p
          className={`text-sm ${connected ? "text-emerald-300" : "text-amber-300"}`}
        >
          {connected
            ? "Recibiendo datos"
            : stale
              ? "Sin conexión: último dato recibido"
              : "Sin conexión con el servidor"}
        </p>
      }
    >
      <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4 lg:gap-x-10">
        {usage.map((item) => (
          <div key={item.label}>
            <dt className="text-sm text-slate-400">{item.label}</dt>
            <dd
              className={`mt-1 text-4xl font-semibold tabular-nums sm:text-5xl ${
                stale ? "text-slate-500" : "text-slate-50"
              }`}
            >
              {item.value != null ? `${Math.round(item.value)}%` : "—"}
            </dd>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-[width] duration-700 ${item.bar} ${
                  stale ? "opacity-40" : ""
                }`}
                style={{ width: `${Math.min(100, item.value ?? 0)}%` }}
              />
            </div>
          </div>
        ))}
        <div>
          <dt className="text-sm text-slate-400">Encendido desde hace</dt>
          <dd
            className={`mt-1 whitespace-nowrap text-3xl font-semibold leading-10 tabular-nums sm:text-4xl sm:leading-[3rem] ${
              stale ? "text-slate-500" : "text-slate-50"
            }`}
          >
            {formatUptime(metrics?.uptime)}
          </dd>
        </div>
      </dl>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 rounded-xl border border-white/10 bg-slate-900/60 p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-100">
              CPU y RAM en vivo
            </h3>
            <div className="flex gap-4 text-sm text-slate-400">
              <span className="flex items-center gap-2">
                <span className="h-0.5 w-4 bg-blue-400" />
                CPU
              </span>
              <span className="flex items-center gap-2">
                <span className="h-0.5 w-4 bg-pink-400" />
                RAM
              </span>
            </div>
          </div>
          <div className="h-60 w-full sm:h-72">
            {history.length < 2 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                {connected ? "Recopilando datos…" : "Sin datos que mostrar"}
              </div>
            ) : (
              <Suspense fallback={null}>
                <MetricsChart history={history} />
              </Suspense>
            )}
          </div>
        </div>
        <Services />
      </div>
    </Section>
  );
}
