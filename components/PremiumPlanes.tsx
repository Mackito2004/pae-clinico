"use client";

interface PremiumPlanesProps {
  volver: () => void;
}

const planes = [
  {
    id: "semanal",
    nombre: "Premium Semanal",
    precio: "6.99",
    periodo: "7 días",
    descripcion: "Ideal para estudiantes que necesitan preparar sus planes de cuidados.",
    destacado: false,
  },
  {
    id: "mensual",
    nombre: "Premium Mensual",
    precio: "25.99",
    periodo: "1 mes",
    descripcion: "Para estudiantes y profesionales que utilizan PAE Clínico frecuentemente.",
    destacado: true,
  },
];

const beneficios = [
  "Acceso a las funcionalidades Premium habilitadas",
  "Biblioteca ampliada de planes de cuidados",
  "Herramientas avanzadas del Lienzo PAE",
  "Guardado de planes en la nube",
  "Exportación de documentos Word y PDF",
  "Nuevos casos clínicos educativos",
];

export default function PremiumPlanes({
  volver,
}: PremiumPlanesProps) {
  return (
    <main className="min-h-screen bg-[#FAF8F4] px-5 py-12 text-[#1C2421]">

      <div className="mx-auto max-w-6xl">

        <button
          type="button"
          onClick={volver}
          className="rounded-xl border border-[#D8D0C1] bg-white px-4 py-2 text-sm font-medium text-[#1E433A] hover:bg-[#F3EFE7]"
        >
          ← Volver a PAE Clínico
        </button>

        <div className="mt-12 text-center">

          <span className="rounded-full border border-[#D49A4A] bg-[#FFF5E5] px-4 py-2 text-xs font-semibold uppercase tracking-widest text-[#8C580E]">
            PAE Clínico Premium
          </span>

          <h1 className="mt-7 font-serif text-4xl font-semibold text-[#152924] md:text-5xl">
            Lleva tus planes de cuidados
            <br />
            al siguiente nivel
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[#645C4E]">
            Una plataforma educativa para estudiantes y
            profesionales de enfermería que desean fortalecer
            su razonamiento clínico y elaborar planes de cuidados.
          </p>

        </div>

        <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">

          {planes.map((plan) => (

            <article
              key={plan.id}
              className={`relative rounded-3xl border p-8 shadow-sm ${
                plan.destacado
                  ? "border-[#D49A4A] bg-[#152924] text-white"
                  : "border-[#DDD5C7] bg-white"
              }`}
            >

              {plan.destacado && (
                <span className="absolute -top-4 left-6 rounded-full bg-[#D49A4A] px-4 py-2 text-xs font-semibold text-[#152924]">
                  PLAN RECOMENDADO
                </span>
              )}

              <h2 className="font-serif text-2xl font-semibold">
                {plan.nombre}
              </h2>

              <p
                className={`mt-3 text-sm ${
                  plan.destacado
                    ? "text-[#C9D6D1]"
                    : "text-[#645C4E]"
                }`}
              >
                {plan.descripcion}
              </p>

              <div className="mt-7 flex items-end gap-2">

                <span className="font-serif text-5xl font-bold">
                  S/ {plan.precio}
                </span>

                <span className="mb-2 text-sm opacity-75">
                  / {plan.periodo}
                </span>

              </div>

              <div
                className={`my-7 h-px ${
                  plan.destacado
                    ? "bg-white/20"
                    : "bg-[#E5DFD3]"
                }`}
              />

              <ul className="space-y-4">

                {beneficios.map((beneficio) => (

                  <li
                    key={beneficio}
                    className="flex items-start gap-3 text-sm"
                  >

                    <span
                      className={
                        plan.destacado
                          ? "text-[#E6B873]"
                          : "text-[#1E433A]"
                      }
                    >
                      ✓
                    </span>

                    <span>{beneficio}</span>

                  </li>

                ))}

              </ul>

              <button
                type="button"
                disabled
                title="Los pagos estarán disponibles próximamente"
                className={`mt-9 w-full cursor-not-allowed rounded-xl px-5 py-3 text-sm font-semibold opacity-70 ${
                  plan.destacado
                    ? "bg-[#E6B873] text-[#152924]"
                    : "bg-[#1E433A] text-white"
                }`}
              >
                Próximamente disponible
              </button>

            </article>

          ))}

        </div>

        <div className="mx-auto mt-10 max-w-4xl rounded-2xl border border-[#DDD5C7] bg-white p-6 text-center">

          <h3 className="font-serif text-xl font-semibold text-[#152924]">
            ¿Prefieres comenzar gratis?
          </h3>

          <p className="mt-2 text-sm text-[#645C4E]">
            Puedes seguir utilizando las funciones gratuitas
            de PAE Clínico sin contratar una suscripción.
          </p>

          <button
            type="button"
            onClick={volver}
            className="mt-5 rounded-xl bg-[#1E433A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#152924]"
          >
            Continuar gratis
          </button>

        </div>

        <p className="mx-auto mt-10 max-w-3xl text-center text-xs leading-relaxed text-[#7D7465]">
          Las funciones Premium descritas representan el
          catálogo previsto para el lanzamiento comercial.
          Algunas todavía se encuentran en desarrollo.
          Los pagos y las suscripciones no están habilitados.
          PAE Clínico es una herramienta educativa que no
          reemplaza el juicio clínico profesional.
        </p>

      </div>

    </main>
  );
}
