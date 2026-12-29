import { Box, Globe, LayoutDashboard, Lock, Network, Terminal } from "lucide-react";
import Section from "./Section";

const TECHNOLOGIES = [
  {
    name: "Docker",
    icon: Box,
    description: "Cada aplicación vive en su contenedor, aislada de las demás.",
  },
  {
    name: "Cloudflare",
    icon: Globe,
    description: "Un túnel seguro publica los servicios y filtra las amenazas.",
  },
  {
    name: "CasaOS",
    icon: LayoutDashboard,
    description: "Panel web para gestionar el servidor desde el navegador.",
  },
  {
    name: "SSH",
    icon: Terminal,
    description: "Acceso remoto a la terminal para administrar el equipo.",
  },
  {
    name: "Red",
    icon: Network,
    description: "Puertos y rutas configurados para el acceso remoto.",
  },
  {
    name: "Seguridad",
    icon: Lock,
    description: "Firewall y autenticación delante de los servicios.",
  },
];

export default function TechStack() {
  return (
    <Section
      id="stack"
      title="Con qué funciona"
      intro="Las piezas de software que convierten el portátil en servidor."
    >
      <ul className="grid gap-x-12 gap-y-8 sm:grid-cols-2 sm:gap-y-12 lg:grid-cols-3">
        {TECHNOLOGIES.map((tech) => {
          const Icon = tech.icon;
          return (
            <li key={tech.name} className="flex gap-4">
              <Icon className="mt-1 h-6 w-6 shrink-0 text-cyan-400" strokeWidth={1.75} />
              <div>
                <h3 className="text-lg font-semibold text-slate-100">{tech.name}</h3>
                <p className="mt-1 leading-relaxed text-slate-400">
                  {tech.description}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
