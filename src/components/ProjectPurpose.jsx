import Section from "./Section";

const USES = [
  {
    title: "Alojar proyectos propios",
    description: "Aplicaciones web y APIs desplegadas para probarlas y enseñarlas.",
  },
  {
    title: "Administrarlo desde cualquier sitio",
    description: "Gestión completa del servidor en remoto, desde cualquier dispositivo.",
  },
  {
    title: "Experimentar sin riesgo",
    description: "Un entorno aislado para probar tecnologías antes de producción.",
  },
];

/** Por qué existe el proyecto y para qué se usa (antes eran dos secciones). */
export default function ProjectPurpose() {
  return (
    <Section id="proyecto" title="Motivación y uso">
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="max-w-prose space-y-5 text-lg leading-relaxed text-slate-300">
          <p>
            El equipo estaba en desuso y seguía siendo funcional. Convertirlo en
            servidor le da una segunda vida y evita comprar una máquina nueva.
          </p>
          <p>
            El proyecto sirve además como práctica en un entorno real: contenedores,
            redes, despliegues y mantenimiento de un servicio que debe seguir
            encendido.
          </p>
        </div>
        <div>
          <h3 className="mb-2 text-base font-semibold text-slate-100">
            Para qué se usa
          </h3>
          <ul className="divide-y divide-white/10">
            {USES.map((use) => (
              <li key={use.title} className="py-4">
                <p className="text-lg font-medium text-slate-100">{use.title}</p>
                <p className="mt-1 leading-relaxed text-slate-400">
                  {use.description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
