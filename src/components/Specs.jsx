import Section from "./Section";

const SPECS = [
  ["Modelo", "Acer Aspire 3 A314-31", "El portátil azul de la portada"],
  ["Procesador", "Intel Celeron N3350", "Dos núcleos, suficiente para servicios ligeros"],
  ["Memoria", "4 GB de RAM", "Obliga a elegir bien qué se ejecuta"],
  ["Almacenamiento", "SSD de 512 GB", "Para datos y proyectos"],
  ["Sistema", "Ubuntu Server 24.04 LTS", "Sin escritorio, con soporte a largo plazo"],
  ["Seguridad", "Firewall activo", "Con actualizaciones de seguridad al día"],
];

export default function Specifications() {
  return (
    <Section
      id="especificaciones"
      title="El hardware"
      intro="Un portátil de consumo normal, sin piezas de servidor."
    >
      <div className="grid items-center gap-10 lg:grid-cols-[2fr_3fr] lg:gap-16">
        <img
          src="/laptop-poster.webp?v=2"
          alt="Acer Aspire 3 azul, abierto"
          width="1400"
          height="1320"
          loading="lazy"
          className="mx-auto w-full max-w-xs lg:max-w-none"
        />
        <dl className="divide-y divide-white/10 border-y border-white/10">
          {SPECS.map(([label, value, note]) => (
            <div
              key={label}
              className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[9rem_1fr] sm:py-5"
            >
              <dt className="text-sm leading-7 text-slate-400">{label}</dt>
              <dd>
                <span className="text-lg font-medium text-slate-100">{value}</span>
                <span className="block text-sm leading-relaxed text-slate-400">
                  {note}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
