/** Marco común de las secciones: mismo ancho, mismo ritmo y mismo título. */
export default function Section({ id, title, intro, aside, children }) {
  return (
    <section id={id} className="scroll-mt-14 border-t border-white/10">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 sm:mb-14">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-balance text-slate-50 sm:text-4xl">
              {title}
            </h2>
            {intro && (
              <p className="mt-3 text-base leading-relaxed text-slate-400 sm:text-lg">
                {intro}
              </p>
            )}
          </div>
          {aside}
        </div>
        {children}
      </div>
    </section>
  );
}
