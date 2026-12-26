"use client";

import { useEffect, useState } from "react";

interface FilaPae {
  id: string;
  nanda: string;
  noc: string;
  nic: string;
  fundamento: string;
  evaluacion: string;
}

const STORAGE_KEY = "pae-clinico-lienzo-v1";

function crearFilaVacia(): FilaPae {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    nanda: "",
    noc: "",
    nic: "",
    fundamento: "",
    evaluacion: "",
  };
}

function escaparHtml(texto: string) {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br/>");
}

export default function LienzoPae() {
  const [filas, setFilas] = useState<FilaPae[]>([crearFilaVacia()]);
  const [copiado, setCopiado] = useState(false);

  // Cargar borrador guardado en el navegador
  useEffect(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      if (guardado) {
        const parsed = JSON.parse(guardado);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setFilas(parsed);
        }
      }
    } catch {
      // Si no hay datos válidos, dejamos una fila vacía
    }
  }, []);

  // Autoguardar cambios
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filas));
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [filas]);

  function actualizarCelda(id: string, campo: keyof Omit<FilaPae, "id">, valor: string) {
    setFilas((prev) =>
      prev.map((fila) => (fila.id === id ? { ...fila, [campo]: valor } : fila))
    );
  }

  function agregarFila() {
    setFilas((prev) => [...prev, crearFilaVacia()]);
  }

  function eliminarFila(id: string) {
    setFilas((prev) => (prev.length === 1 ? [crearFilaVacia()] : prev.filter((f) => f.id !== id)));
  }

  function limpiarLienzo() {
    setFilas([crearFilaVacia()]);
  }

  async function copiarParaWord() {
    const encabezados = [
      "NANDA",
      "NOC",
      "NIC",
      "Fundamento científico",
      "Evaluación",
    ];

    const htmlFilas = filas
      .map(
        (f) => `
          <tr>
            <td style="border:1px solid #1E433A;padding:8px;vertical-align:top;">${escaparHtml(f.nanda)}</td>
            <td style="border:1px solid #1E433A;padding:8px;vertical-align:top;">${escaparHtml(f.noc)}</td>
            <td style="border:1px solid #1E433A;padding:8px;vertical-align:top;">${escaparHtml(f.nic)}</td>
            <td style="border:1px solid #1E433A;padding:8px;vertical-align:top;">${escaparHtml(f.fundamento)}</td>
            <td style="border:1px solid #1E433A;padding:8px;vertical-align:top;">${escaparHtml(f.evaluacion)}</td>
          </tr>`
      )
      .join("");

    const htmlTabla = `
      <table style="border-collapse:collapse;width:100%;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;">
        <thead>
          <tr>
            ${encabezados
              .map(
                (h) =>
                  `<th style="border:1px solid #1E433A;background-color:#152924;color:#FAF8F4;padding:8px;text-align:left;">${h}</th>`
              )
              .join("")}
          </tr>
        </thead>
        <tbody>${htmlFilas}</tbody>
      </table>
    `;

    const textoPlano = [
      encabezados.join("\t"),
      ...filas.map((f) =>
        [f.nanda, f.noc, f.nic, f.fundamento, f.evaluacion]
          .map((c) => c.replace(/\n/g, " "))
          .join("\t")
      ),
    ].join("\n");

    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        const item = new ClipboardItem({
          "text/html": new Blob([htmlTabla], { type: "text/html" }),
          "text/plain": new Blob([textoPlano], { type: "text/plain" }),
        });
        await navigator.clipboard.write([item]);
      } else {
        await navigator.clipboard.writeText(textoPlano);
      }
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      alert("No se pudo copiar automáticamente. Intenta nuevamente.");
    }
  }

  return (
    <section className="rounded-2xl border border-[#DDD5C7] bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#152924]">
            Lienzo de Plan de Cuidados (PAE)
          </h2>
          <p className="text-xs text-[#645C4E]">
            Escribe tu plan en la tabla. Se guarda automáticamente en tu navegador y puedes pegarlo directo en Word.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={agregarFila}
            className="rounded-xl border border-[#CFC6B5] bg-[#FAF8F4] px-3.5 py-2 text-xs font-medium text-[#152924] transition hover:bg-[#EFEAE0]"
          >
            + Agregar fila
          </button>
          <button
            type="button"
            onClick={limpiarLienzo}
            className="rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs font-medium text-[#645C4E] transition hover:bg-[#F7F4EE]"
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={copiarParaWord}
            className="rounded-xl bg-[#1E433A] px-4 py-2 text-xs font-semibold text-[#FAF8F4] transition hover:bg-[#152924]"
          >
            {copiado ? "✓ Copiado para Word" : "Copiar tabla para Word"}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#D8D0C1]">
        <table className="w-full min-w-[900px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#152924] text-[#FAF8F4]">
              <th className="w-[20%] border-r border-[#2B4941] px-3 py-2.5 text-xs font-semibold">
                NANDA
              </th>
              <th className="w-[20%] border-r border-[#2B4941] px-3 py-2.5 text-xs font-semibold">
                NOC
              </th>
              <th className="w-[20%] border-r border-[#2B4941] px-3 py-2.5 text-xs font-semibold">
                NIC
              </th>
              <th className="w-[20%] border-r border-[#2B4941] px-3 py-2.5 text-xs font-semibold">
                Fundamento científico
              </th>
              <th className="w-[20%] px-3 py-2.5 text-xs font-semibold">
                Evaluación
              </th>
              <th className="w-10 px-2 py-2.5 text-center text-xs font-semibold">
                <span className="sr-only">Eliminar</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filas.map((fila) => (
              <tr key={fila.id} className="border-t border-[#E5DFD3] align-top">
                <td className="border-r border-[#E5DFD3] p-1.5">
                  <textarea
                    value={fila.nanda}
                    onChange={(e) => actualizarCelda(fila.id, "nanda", e.target.value)}
                    placeholder="Código, etiqueta, r/c, m/p..."
                    rows={6}
                    className="w-full resize-y rounded-lg border border-transparent bg-[#FAF8F4]/60 p-2 text-xs text-[#1C2421] placeholder:text-[#9A9182] focus:border-[#1E433A] focus:bg-white focus:outline-none"
                  />
                </td>
                <td className="border-r border-[#E5DFD3] p-1.5">
                  <textarea
                    value={fila.noc}
                    onChange={(e) => actualizarCelda(fila.id, "noc", e.target.value)}
                    placeholder="Resultado esperado, indicadores, escala..."
                    rows={6}
                    className="w-full resize-y rounded-lg border border-transparent bg-[#FAF8F4]/60 p-2 text-xs text-[#1C2421] placeholder:text-[#9A9182] focus:border-[#1E433A] focus:bg-white focus:outline-none"
                  />
                </td>
                <td className="border-r border-[#E5DFD3] p-1.5">
                  <textarea
                    value={fila.nic}
                    onChange={(e) => actualizarCelda(fila.id, "nic", e.target.value)}
                    placeholder="Intervenciones y actividades..."
                    rows={6}
                    className="w-full resize-y rounded-lg border border-transparent bg-[#FAF8F4]/60 p-2 text-xs text-[#1C2421] placeholder:text-[#9A9182] focus:border-[#1E433A] focus:bg-white focus:outline-none"
                  />
                </td>
                <td className="border-r border-[#E5DFD3] p-1.5">
                  <textarea
                    value={fila.fundamento}
                    onChange={(e) => actualizarCelda(fila.id, "fundamento", e.target.value)}
                    placeholder="Base científica de las intervenciones..."
                    rows={6}
                    className="w-full resize-y rounded-lg border border-transparent bg-[#FAF8F4]/60 p-2 text-xs text-[#1C2421] placeholder:text-[#9A9182] focus:border-[#1E433A] focus:bg-white focus:outline-none"
                  />
                </td>
                <td className="p-1.5">
                  <textarea
                    value={fila.evaluacion}
                    onChange={(e) => actualizarCelda(fila.id, "evaluacion", e.target.value)}
                    placeholder="Resultado final y puntuación diana..."
                    rows={6}
                    className="w-full resize-y rounded-lg border border-transparent bg-[#FAF8F4]/60 p-2 text-xs text-[#1C2421] placeholder:text-[#9A9182] focus:border-[#1E433A] focus:bg-white focus:outline-none"
                  />
                </td>
                <td className="p-1.5 text-center">
                  <button
                    type="button"
                    onClick={() => eliminarFila(fila.id)}
                    title="Eliminar fila"
                    className="mt-1 rounded-lg px-2 py-1 text-xs text-[#8C3B2B] transition hover:bg-[#FCECE8]"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
