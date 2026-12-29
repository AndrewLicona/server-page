import Section from "./Section";

/** Recorrido de una petición, desde el visitante hasta las métricas. */
const REQUEST = [
  {
    name: "Cloudflare",
    detail: "miserverlab.xyz",
    description: "Recibe la visita y la lleva al servidor por un túnel cifrado.",
  },
  {
    name: "nginx",
    detail: "puerto 8080",
    description: "Sirve la web y reenvía al backend lo que llega a /api.",
  },
  {
    name: "FastAPI",
    detail: "red interna, puerto 8000",
    description: "Responde a /api/metrics. Su puerto no se publica fuera de Docker.",
  },
  {
    name: "psutil",
    detail: "/proc del sistema",
    description: "Lee CPU, memoria, disco y tiempo encendido.",
  },
];

export default function Architecture() {
  return (
    <Section
      id="arquitectura"
      title="Arquitectura"
      intro="Qué ocurre cuando esta página pide las métricas del servidor."
    >
      <ol className="grid gap-y-8 lg:grid-cols-4 lg:gap-x-8">
        {REQUEST.map((step, index) => (
          <li
            key={step.name}
            className="border-l border-white/15 pl-5 lg:border-l-0 lg:border-t lg:pl-0 lg:pt-5"
          >
            <h3 className="text-lg font-semibold text-slate-100">
              <span className="mr-2 tabular-nums text-accent">{index + 1}</span>
              {step.name}
            </h3>
            <p className="mt-1 font-mono text-sm text-slate-400">{step.detail}</p>
            <p className="mt-3 leading-relaxed text-slate-300">{step.description}</p>
          </li>
        ))}
      </ol>
      <p className="mt-12 max-w-2xl leading-relaxed text-slate-400">
        El frontend y el backend son dos contenedores definidos en el mismo
        archivo de Docker Compose. Dokploy los reconstruye con cada cambio en la
        rama principal del repositorio.
      </p>
    </Section>
  );
}
