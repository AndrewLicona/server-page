import { ArrowUpRight } from "lucide-react";
import { useServerStore } from "../store/serverStore";

/** Servicios publicados, con el estado que comprueba el backend. */
export default function Services() {
  const { services, connected } = useServerStore();
  const known = connected && services?.length ? services : null;

  return (
    <div className="rounded-xl border border-white/10 bg-slate-900/60 p-5">
      <h3 className="mb-2 text-base font-semibold text-slate-100">
        Servicios publicados
      </h3>
      {known ? (
        <ul className="divide-y divide-white/10">
          {known.map((service) => (
            <li key={service.slug ?? service.name}>
              <a
                href={service.url}
                target="_blank"
                rel="noreferrer"
                className="group flex min-h-14 items-center gap-3 py-2"
              >
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    service.online ? "bg-emerald-400" : "bg-red-400"
                  }`}
                />
                <span className="min-w-0 flex-1 truncate text-slate-200 transition-colors group-hover:text-cyan-300">
                  {service.name}
                </span>
                <span
                  className={`text-sm ${
                    service.online ? "text-slate-400" : "text-red-300"
                  }`}
                >
                  {service.online ? "Activo" : "Caído"}
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500 transition-colors group-hover:text-cyan-300" />
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-3 text-sm leading-relaxed text-slate-400">
          Ahora mismo no hay datos del estado de los servicios.
        </p>
      )}
    </div>
  );
}
