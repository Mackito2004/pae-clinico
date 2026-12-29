"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

interface PaeCatalogo {
  id: string;
  titulo: string;
  patologia: string;
  area: string;
  resumen: string;
  nivel_acceso: "free" | "premium";
}

export default function PruebaCatalogo() {
  const [paes, setPaes] = useState<PaeCatalogo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargarCatalogo() {
      const { data, error } = await supabase
        .from("paes_catalogo")
        .select(
          "id, titulo, patologia, area, resumen, nivel_acceso"
        )
        .order("id");

      if (error) {
        setError(error.message);
      } else {
        setPaes(data ?? []);
      }

      setCargando(false);
    }

    cargarCatalogo();
  }, []);

  return (
    <main className="min-h-screen bg-[#FAF8F4] p-8 text-[#152924]">
      <div className="mx-auto max-w-5xl">
        <h1 className="font-serif text-3xl font-bold">
          Prueba de conexión: PAE Clínico
        </h1>

        <p className="mt-3 text-sm">
          Verificación del catálogo público de Supabase.
        </p>

        {cargando && (
          <p className="mt-6">Cargando registros...</p>
        )}

        {error && (
          <p className="mt-6 text-red-700">
            Error: {error}
          </p>
        )}

        {!cargando && !error && (
          <>
            <p className="mt-6 font-semibold">
              Total de PAE encontrados: {paes.length}
            </p>

            <div className="mt-6 space-y-3">
              {paes.map((pae) => (
                <article
                  key={pae.id}
                  className="rounded-xl border bg-white p-4"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <h2 className="font-semibold">
                      {pae.id}: {pae.titulo}
                    </h2>

                    <span
                      className={
                        pae.nivel_acceso === "free"
                          ? "text-green-700"
                          : "text-amber-700"
                      }
                    >
                      {pae.nivel_acceso === "free"
                        ? "Gratuito"
                        : "Premium"}
                    </span>
                  </div>

                  <p className="mt-2 text-sm">
                    {pae.patologia}
                  </p>

                  <p className="mt-1 text-xs text-gray-600">
                    {pae.area}
                  </p>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}