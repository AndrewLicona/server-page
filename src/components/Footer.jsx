const LINK =
  "text-slate-300 underline decoration-white/20 underline-offset-4 transition-colors hover:text-accent";

export default function Footer() {
  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-10 text-sm leading-relaxed text-slate-400 sm:px-6 md:flex-row md:justify-between">
        <p>
          Documentación y código en{" "}
          <a
            className={LINK}
            href="https://github.com/AndrewLicona/server-page"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
        </p>
        <p>
          Modelo 3D:{" "}
          <a
            className={LINK}
            href="https://sketchfab.com/3d-models/laptop-676e365f61f544e9a0236b7519e1bc90"
            target="_blank"
            rel="noreferrer"
          >
            Laptop, de GeniusPilot2016
          </a>{" "}
          (
          <a
            className={LINK}
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY 4.0
          </a>
          , con colores modificados)
        </p>
      </div>
    </footer>
  );
}
