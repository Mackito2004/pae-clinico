export const instant = false;
import { obtenerCatalogoPae } from "../../lib/paes-catalogo";

export default async function PruebaServidor() {
  const paes = await obtenerCatalogoPae();

  const gratuitos = paes.filter(
    (pae) => pae.nivel_acceso === "free"
  );

  const premium = paes.filter(
    (pae) => pae.nivel_acceso === "premium"
  );

  return (
    <main className="min-h-screen bg-[#FAF8F4] p-8 text-[#152924]">
      <div className="mx-auto max-w-4xl">
        <h1 className="font-serif text-3xl font-bold">
          PAE ClÃ­nico: prueba del servidor
        </h1>

        <p className="mt-4">
          Total de PAE: <strong>{paes.length}</strong>
        </p>

        <p className="mt-2">
          Gratuitos: <strong>{gratuitos.length}</strong>
        </p>

        <p className="mt-2">
          Premium: <strong>{premium.length}</strong>
        </p>

        <div className="mt-8 space-y-3">
          {paes.map((pae) => (
            <article
              key={pae.id}
              className="rounded-xl border bg-white p-4"
            >
              <h2 className="font-semibold">
                {pae.id}: {pae.titulo}
              </h2>

              <p className="mt-1 text-sm">
                {pae.patologia}
              </p>

              <p className="mt-2 text-xs">
                {pae.nivel_acceso === "free"
                  ? "ðŸŸ¢ Gratuito"
                  : "ðŸ”’ Premium"}
              </p>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
