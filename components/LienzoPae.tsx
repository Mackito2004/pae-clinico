"use client";

import { useEffect, useMemo, useState } from "react";

export interface LienzoNocItem {
  codigo: string;
  resultado: string;
  dominio?: string;
  clase?: string;
  indicadores: string[];
  escala: string;
}

export interface LienzoNicItem {
  codigo: string;
  intervencion: string;
  dominio?: string;
  clase?: string;
  actividades: string[];
}

export interface LienzoNandaItem {
  codigo: string;
  etiqueta: string;
  dominio: string;
  clase: string;
  relacionadoCon?: string;
  evidenciadoPor?: string;
}

interface LienzoPaeProps {
  nandaCatalogo: LienzoNandaItem[];
  nocCatalogo: LienzoNocItem[];
  nicCatalogo: LienzoNicItem[];
}

interface FilaPae {
  id: string;
  nanda: string;
  noc: string;
  nic: string;
  fundamento: string;
  evaluacion: string;
}

type TipoBusqueda = "nanda" | "noc" | "nic";
type CampoPae = keyof Omit<FilaPae, "id">;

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

function esFilaValida(valor: unknown): valor is FilaPae {
  if (typeof valor !== "object" || valor === null) {
    return false;
  }

  const fila = valor as Record<string, unknown>;

  return (
    typeof fila.id === "string" &&
    fila.id.length > 0 &&
    ["nanda", "noc", "nic", "fundamento", "evaluacion"].every(
      (campo) => typeof fila[campo] === "string"
    )
  );
}

function normalizar(texto: string) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function escaparHtml(texto: string) {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "<br/>");
}

function formatearNegritasWord(texto: string) {
  const escapado = escaparHtml(texto);

  return escapado.replace(
    /^(Código:|Etiqueta:|Dominio:|Clase:|Dx:|Indicadores:|Actividades:|Escala:)/gm,
    "<strong>$1</strong>"
  );
}

function obtenerCodigos(texto: string): string[] {
  return [
    ...texto.matchAll(/^Código:\s*(\d+)/gm),
  ].map((coincidencia) => coincidencia[1]);
}

export default function LienzoPae({
  nandaCatalogo,
  nocCatalogo,
  nicCatalogo,
}: LienzoPaeProps) {
  const [filas, setFilas] = useState<FilaPae[]>([
    crearFilaVacia(),
  ]);

  const [filaActivaId, setFilaActivaId] = useState<string | null>(
    null
  );

  const [datosCargados, setDatosCargados] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const [tipoBusqueda, setTipoBusqueda] =
    useState<TipoBusqueda>("nanda");

  const [termino, setTermino] = useState("");
  const [mostrarBuscador, setMostrarBuscador] = useState(true);

  const [itemExpandido, setItemExpandido] = useState<
    string | null
  >(null);

  const [seleccionados, setSeleccionados] = useState<
    Record<string, boolean>
  >({});

  // Recuperar información antes de activar el guardado.
  useEffect(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);

      if (guardado) {
        const parsed: unknown = JSON.parse(guardado);

        if (Array.isArray(parsed)) {
          const filasValidas = parsed.filter(esFilaValida);

          if (filasValidas.length > 0) {
            setFilas(filasValidas);
            setFilaActivaId(filasValidas[0].id);
          }
        }
      }
    } catch (error) {
      console.error(
        "No se pudo recuperar el Lienzo PAE:",
        error
      );
    } finally {
      setDatosCargados(true);
    }
  }, []);

  // Guardar únicamente después de recuperar los datos.
  useEffect(() => {
    if (!datosCargados) return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(filas)
      );
    } catch (error) {
      console.error(
        "No se pudo guardar el Lienzo PAE:",
        error
      );
    }
  }, [filas, datosCargados]);

  const idFilaDestino = useMemo(() => {
    if (
      filaActivaId &&
      filas.some((fila) => fila.id === filaActivaId)
    ) {
      return filaActivaId;
    }

    return filas[0]?.id ?? null;
  }, [filaActivaId, filas]);

  const indiceFilaDestino = filas.findIndex(
    (fila) => fila.id === idFilaDestino
  );

  const resultados = useMemo(() => {
    const q = normalizar(termino.trim());

    if (!q) {
      if (tipoBusqueda === "nanda") {
        return nandaCatalogo.slice(0, 6);
      }

      if (tipoBusqueda === "noc") {
        return nocCatalogo.slice(0, 6);
      }

      return nicCatalogo.slice(0, 6);
    }

    if (tipoBusqueda === "nanda") {
      return nandaCatalogo
        .filter((item) =>
          normalizar(
            `${item.codigo} ${item.etiqueta} ${item.dominio} ${item.clase}`
          ).includes(q)
        )
        .slice(0, 8);
    }

    if (tipoBusqueda === "noc") {
      return nocCatalogo
        .filter((item) =>
          normalizar(
            `${item.codigo} ${item.resultado} ${item.dominio ?? ""} ${item.clase ?? ""} ${item.indicadores.join(" ")}`
          ).includes(q)
        )
        .slice(0, 8);
    }

    return nicCatalogo
      .filter((item) =>
        normalizar(
          `${item.codigo} ${item.intervencion} ${item.dominio ?? ""} ${item.clase ?? ""} ${item.actividades.join(" ")}`
        ).includes(q)
      )
      .slice(0, 8);
  }, [
    termino,
    tipoBusqueda,
    nandaCatalogo,
    nocCatalogo,
    nicCatalogo,
  ]);

  function actualizarCelda(
    id: string,
    campo: CampoPae,
    valor: string
  ) {
    setFilas((prev) =>
      prev.map((fila) =>
        fila.id === id
          ? { ...fila, [campo]: valor }
          : fila
      )
    );
  }

  function insertarEnFila(
    campo: "nanda" | "noc" | "nic",
    textoNuevo: string
  ): boolean {
    if (!idFilaDestino) return false;

    const filaDestino = filas.find(
      (fila) => fila.id === idFilaDestino
    );

    if (!filaDestino) return false;

    const contenidoActual = filaDestino[campo].trim();
    const nuevo = textoNuevo.trim();

    const codigoNuevo = obtenerCodigos(nuevo)[0];

    if (codigoNuevo) {
      const codigosExistentes =
        obtenerCodigos(contenidoActual);

      if (codigosExistentes.includes(codigoNuevo)) {
        window.alert(
          `El código ${codigoNuevo} ya está insertado en esta columna.`
        );

        return false;
      }
    }

    if (contenidoActual.includes(nuevo)) {
      window.alert(
        "Este elemento ya está insertado en la fila."
      );

      return false;
    }

    setFilas((prev) =>
      prev.map((fila) => {
        if (fila.id !== idFilaDestino) {
          return fila;
        }

        const actual = fila[campo].trim();

        return {
          ...fila,
          [campo]: actual
            ? `${actual}\n\n${nuevo}`
            : nuevo,
        };
      })
    );

    return true;
  }

  function alternarItemExpandido(
    clave: string,
    lista: string[]
  ) {
    if (itemExpandido === clave) {
      setItemExpandido(null);
      return;
    }

    setItemExpandido(clave);

    const inicial: Record<string, boolean> = {};

    lista.forEach((_, idx) => {
      inicial[String(idx)] = false;
    });

    setSeleccionados(inicial);
  }

  function marcarTodos(
    lista: string[],
    estado: boolean
  ) {
    const nuevo: Record<string, boolean> = {};

    lista.forEach((_, idx) => {
      nuevo[String(idx)] = estado;
    });

    setSeleccionados(nuevo);
  }

  function agregarFila() {
    const nueva = crearFilaVacia();

    setFilas((prev) => [...prev, nueva]);
    setFilaActivaId(nueva.id);
  }

  function eliminarFila(id: string) {
    const filaEliminar = filas.find(
      (fila) => fila.id === id
    );

    if (!filaEliminar) return;

    const tieneContenido = (
      [
        filaEliminar.nanda,
        filaEliminar.noc,
        filaEliminar.nic,
        filaEliminar.fundamento,
        filaEliminar.evaluacion,
      ]
    ).some((valor) => valor.trim() !== "");

    if (tieneContenido) {
      const confirmar = window.confirm(
        "¿Deseas eliminar esta fila del PAE?\n\n" +
        "Se perderá toda la información de esta fila."
      );

      if (!confirmar) return;
    }

    if (filas.length === 1) {
      const nueva = crearFilaVacia();

      setFilas([nueva]);
      setFilaActivaId(nueva.id);
      return;
    }

    const restantes = filas.filter(
      (fila) => fila.id !== id
    );

    setFilas(restantes);

    if (filaActivaId === id) {
      setFilaActivaId(restantes[0]?.id ?? null);
    }
  }

  function limpiarLienzo() {
    const tieneContenido = filas.some((fila) =>
      [
        fila.nanda,
        fila.noc,
        fila.nic,
        fila.fundamento,
        fila.evaluacion,
      ].some((valor) => valor.trim() !== "")
    );

    if (tieneContenido) {
      const confirmar = window.confirm(
        "¿Estás seguro de que deseas limpiar todo el Lienzo PAE?\n\n" +
        "Se eliminarán los diagnósticos NANDA, resultados NOC, " +
        "intervenciones NIC, fundamentos científicos y evaluaciones.\n\n" +
        "Esta acción no se puede deshacer."
      );

      if (!confirmar) return;
    }

    const nueva = crearFilaVacia();

    setFilas([nueva]);
    setFilaActivaId(nueva.id);
    setItemExpandido(null);
    setSeleccionados({});
    setCopiado(false);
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
        (fila) => `
          <tr>
            <td style="border:1px solid #1E433A;padding:8px;vertical-align:top;">${formatearNegritasWord(fila.nanda)}</td>
            <td style="border:1px solid #1E433A;padding:8px;vertical-align:top;">${formatearNegritasWord(fila.noc)}</td>
            <td style="border:1px solid #1E433A;padding:8px;vertical-align:top;">${formatearNegritasWord(fila.nic)}</td>
            <td style="border:1px solid #1E433A;padding:8px;vertical-align:top;">${escaparHtml(fila.fundamento)}</td>
            <td style="border:1px solid #1E433A;padding:8px;vertical-align:top;">${escaparHtml(fila.evaluacion)}</td>
          </tr>
        `
      )
      .join("");

    const htmlTabla = `
      <table style="border-collapse:collapse;width:100%;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;">
        <thead>
          <tr>
            ${encabezados
              .map(
                (encabezado) =>
                  `<th style="border:1px solid #1E433A;background-color:#152924;color:#FAF8F4;padding:8px;text-align:left;">${encabezado}</th>`
              )
              .join("")}
          </tr>
        </thead>
        <tbody>${htmlFilas}</tbody>
      </table>
    `;

    const textoPlano = [
      encabezados.join("\t"),
      ...filas.map((fila) =>
        [
          fila.nanda,
          fila.noc,
          fila.nic,
          fila.fundamento,
          fila.evaluacion,
        ]
          .map((celda) => celda.replace(/\n/g, " "))
          .join("\t")
      ),
    ].join("\n");

    try {
      if (
        typeof ClipboardItem !== "undefined" &&
        navigator.clipboard?.write
      ) {
        const item = new ClipboardItem({
          "text/html": new Blob(
            [htmlTabla],
            { type: "text/html" }
          ),
          "text/plain": new Blob(
            [textoPlano],
            { type: "text/plain" }
          ),
        });

        await navigator.clipboard.write([item]);
      } else {
        await navigator.clipboard.writeText(
          textoPlano
        );
      }

      setCopiado(true);

      setTimeout(() => {
        setCopiado(false);
      }, 2500);
    } catch {
      window.alert(
        "No se pudo copiar automáticamente. Intenta nuevamente."
      );
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-[#DDD5C7] bg-white p-4 shadow-sm sm:p-6">

      {/* Encabezado */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#152924]">
            Lienzo de Plan de Cuidados (PAE)
          </h2>

          <p className="text-xs text-[#645C4E]">
            Elige tus indicadores NOC y actividades NIC antes
            de insertarlos en la fila #{indiceFilaDestino + 1}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">

          <button
            type="button"
            onClick={() =>
              setMostrarBuscador((valor) => !valor)
            }
            className="rounded-xl border border-[#CFC6B5] bg-white px-3.5 py-2 text-xs font-medium text-[#152924] transition hover:bg-[#F7F4EE]"
          >
            {mostrarBuscador
              ? "Ocultar buscador"
              : "Mostrar buscador"}
          </button>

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
            {copiado
              ? "✓ Copiado para Word"
              : "Copiar tabla para Word"}
          </button>

        </div>
      </div>

      {/* Buscador NANDA, NOC y NIC */}

      {mostrarBuscador && (
        <div className="rounded-xl border border-[#DDD5C7] bg-[#FAF8F4] p-3.5">

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">

            <div className="flex gap-1.5">
              {(
                ["nanda", "noc", "nic"] as TipoBusqueda[]
              ).map((tipo) => (
                <button
                  key={tipo}
                  type="button"
                  onClick={() => {
                    setTipoBusqueda(tipo);
                    setItemExpandido(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition ${
                    tipoBusqueda === tipo
                      ? "bg-[#152924] text-[#FAF8F4]"
                      : "border border-[#CFC6B5] bg-white text-[#3A352D] hover:bg-[#EFEAE0]"
                  }`}
                >
                  {tipo}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={termino}
              onChange={(evento) => {
                setTermino(evento.target.value);
                setItemExpandido(null);
              }}
              placeholder={`Buscar ${tipoBusqueda.toUpperCase()} por código o nombre...`}
              className="flex-1 rounded-lg border border-[#D8D0C1] bg-white px-3 py-1.5 text-xs text-[#1C2421] placeholder:text-[#9A9182] focus:border-[#1E433A] focus:outline-none"
            />

          </div>

          <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">

            {resultados.length === 0 ? (
              <p className="py-2 text-center text-xs text-[#7D7465]">
                No se encontraron resultados para “{termino}”.
              </p>

            ) : tipoBusqueda === "nanda" ? (

              (resultados as LienzoNandaItem[]).map(
                (item) => (
                  <div
                    key={item.codigo}
                    className="flex items-start justify-between gap-3 rounded-lg border border-[#E5DFD3] bg-white px-3 py-2"
                  >

                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#152924]">
                        [{item.codigo}] {item.etiqueta}
                      </p>

                      <p className="truncate text-[11px] text-[#645C4E]">
                        Dominio: {item.dominio} · Clase: {item.clase}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const bloques = [
                          `Código: ${item.codigo} ${item.etiqueta}`,
                          `Dominio: ${item.dominio}`,
                          `Clase: ${item.clase}`,
                        ];

                        if (
                          item.relacionadoCon ||
                          item.evidenciadoPor
                        ) {
                          const dxPartes = [
                            item.etiqueta,
                          ];

                          if (item.relacionadoCon) {
                            dxPartes.push(
                              `r/c ${item.relacionadoCon}`
                            );
                          }

                          if (item.evidenciadoPor) {
                            dxPartes.push(
                              `m/p ${item.evidenciadoPor}`
                            );
                          }

                          bloques.push(
                            `Dx: ${dxPartes.join(" ")}`
                          );
                        } else {
                          bloques.push(
                            `Dx: ${item.etiqueta}`
                          );
                        }

                        insertarEnFila(
                          "nanda",
                          bloques.join("\n")
                        );
                      }}
                      className="shrink-0 rounded-lg bg-[#1E433A] px-2.5 py-1 text-[11px] font-medium text-[#FAF8F4] transition hover:bg-[#152924]"
                    >
                      + Insertar
                    </button>

                  </div>
                )
              )

            ) : tipoBusqueda === "noc" ? (

              (resultados as LienzoNocItem[]).map(
                (item) => {
                  const clave = `noc-${item.codigo}`;
                  const abierto =
                    itemExpandido === clave;

                  const cantidadMarcada =
                    item.indicadores.filter(
                      (_, idx) =>
                        seleccionados[String(idx)]
                    ).length;

                  return (
                    <div
                      key={item.codigo}
                      className="rounded-lg border border-[#E5DFD3] bg-white px-3 py-2"
                    >

                      <div className="flex items-start justify-between gap-3">

                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#152924]">
                            [{item.codigo}] {item.resultado}
                          </p>

                          <p className="truncate text-[11px] text-[#645C4E]">
                            {item.indicadores.length} indicadores · Escala: {item.escala}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            alternarItemExpandido(
                              clave,
                              item.indicadores
                            )
                          }
                          className="shrink-0 rounded-lg border border-[#1E433A] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1E433A] transition hover:bg-[#EFEAE0]"
                        >
                          {abierto
                            ? "Cerrar"
                            : "Elegir indicadores"}
                        </button>

                      </div>

                      {abierto && (
                        <div className="mt-2.5 space-y-2 border-t border-[#E5DFD3] pt-2.5">

                          <div className="flex items-center justify-between text-[11px] text-[#645C4E]">

                            <span>
                              Marca solo los indicadores que usarás:
                            </span>

                            <div className="flex gap-2">

                              <button
                                type="button"
                                onClick={() =>
                                  marcarTodos(
                                    item.indicadores,
                                    true
                                  )
                                }
                                className="font-medium text-[#1E433A] underline"
                              >
                                Todos
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  marcarTodos(
                                    item.indicadores,
                                    false
                                  )
                                }
                                className="font-medium text-[#645C4E] underline"
                              >
                                Ninguno
                              </button>

                            </div>
                          </div>

                          <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">

                            {item.indicadores.map(
                              (indicador, idx) => (
                                <label
                                  key={idx}
                                  className="flex cursor-pointer items-start gap-2 text-xs text-[#1C2421]"
                                >

                                  <input
                                    type="checkbox"
                                    checked={
                                      !!seleccionados[
                                        String(idx)
                                      ]
                                    }
                                    onChange={(evento) =>
                                      setSeleccionados(
                                        (prev) => ({
                                          ...prev,
                                          [String(idx)]:
                                            evento.target.checked,
                                        })
                                      )
                                    }
                                    className="mt-0.5 accent-[#1E433A]"
                                  />

                                  <span>
                                    {indicador}
                                  </span>

                                </label>
                              )
                            )}

                          </div>

                          <div className="flex justify-end pt-1">

                            <button
                              type="button"
                              onClick={() => {
                                const elegidos =
                                  item.indicadores.filter(
                                    (_, idx) =>
                                      seleccionados[
                                        String(idx)
                                      ]
                                  );

                                const bloques = [
                                  `Código: ${item.codigo}`,
                                  `Etiqueta: ${item.resultado}`,
                                ];

                                if (item.dominio) {
                                  bloques.push(
                                    `Dominio: ${item.dominio}`
                                  );
                                }

                                if (item.clase) {
                                  bloques.push(
                                    `Clase: ${item.clase}`
                                  );
                                }

                                if (elegidos.length > 0) {
                                  bloques.push(
                                    `Indicadores:\n${elegidos
                                      .map(
                                        (indicador) =>
                                          `- ${indicador}`
                                      )
                                      .join("\n")}`
                                  );
                                }

                                bloques.push(
                                  `Escala: ${item.escala}`
                                );

                                const insertado =
                                  insertarEnFila(
                                    "noc",
                                    bloques.join("\n")
                                  );

                                if (insertado) {
                                  setItemExpandido(null);
                                }
                              }}
                              className="rounded-lg bg-[#1E433A] px-3 py-1.5 text-[11px] font-semibold text-[#FAF8F4] transition hover:bg-[#152924]"
                            >
                              + Insertar NOC ({cantidadMarcada} ind.)
                            </button>

                          </div>

                        </div>
                      )}

                    </div>
                  );
                }
              )

            ) : (

              (resultados as LienzoNicItem[]).map(
                (item) => {
                  const clave = `nic-${item.codigo}`;
                  const abierto =
                    itemExpandido === clave;

                  const cantidadMarcada =
                    item.actividades.filter(
                      (_, idx) =>
                        seleccionados[String(idx)]
                    ).length;

                  return (
                    <div
                      key={item.codigo}
                      className="rounded-lg border border-[#E5DFD3] bg-white px-3 py-2"
                    >

                      <div className="flex items-start justify-between gap-3">

                        <div className="min-w-0">

                          <p className="truncate text-xs font-semibold text-[#152924]">
                            [{item.codigo}] {item.intervencion}
                          </p>

                          <p className="truncate text-[11px] text-[#645C4E]">
                            {item.actividades.length} actividades
                          </p>

                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            alternarItemExpandido(
                              clave,
                              item.actividades
                            )
                          }
                          className="shrink-0 rounded-lg border border-[#1E433A] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1E433A] transition hover:bg-[#EFEAE0]"
                        >
                          {abierto
                            ? "Cerrar"
                            : "Elegir actividades"}
                        </button>

                      </div>

                      {abierto && (
                        <div className="mt-2.5 space-y-2 border-t border-[#E5DFD3] pt-2.5">

                          <div className="flex items-center justify-between text-[11px] text-[#645C4E]">

                            <span>
                              Marca solo las actividades que usarás:
                            </span>

                            <div className="flex gap-2">

                              <button
                                type="button"
                                onClick={() =>
                                  marcarTodos(
                                    item.actividades,
                                    true
                                  )
                                }
                                className="font-medium text-[#1E433A] underline"
                              >
                                Todas
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  marcarTodos(
                                    item.actividades,
                                    false
                                  )
                                }
                                className="font-medium text-[#645C4E] underline"
                              >
                                Ninguna
                              </button>

                            </div>

                          </div>

                          <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">

                            {item.actividades.map(
                              (actividad, idx) => (
                                <label
                                  key={idx}
                                  className="flex cursor-pointer items-start gap-2 text-xs text-[#1C2421]"
                                >

                                  <input
                                    type="checkbox"
                                    checked={
                                      !!seleccionados[
                                        String(idx)
                                      ]
                                    }
                                    onChange={(evento) =>
                                      setSeleccionados(
                                        (prev) => ({
                                          ...prev,
                                          [String(idx)]:
                                            evento.target.checked,
                                        })
                                      )
                                    }
                                    className="mt-0.5 accent-[#1E433A]"
                                  />

                                  <span>
                                    {actividad}
                                  </span>

                                </label>
                              )
                            )}

                          </div>

                          <div className="flex justify-end pt-1">

                            <button
                              type="button"
                              onClick={() => {
                                const elegidas =
                                  item.actividades.filter(
                                    (_, idx) =>
                                      seleccionados[
                                        String(idx)
                                      ]
                                  );

                                const bloques = [
                                  `Código: ${item.codigo}`,
                                  `Etiqueta: ${item.intervencion}`,
                                ];

                                if (item.dominio) {
                                  bloques.push(
                                    `Dominio: ${item.dominio}`
                                  );
                                }

                                if (item.clase) {
                                  bloques.push(
                                    `Clase: ${item.clase}`
                                  );
                                }

                                if (elegidas.length > 0) {
                                  bloques.push(
                                    `Actividades:\n${elegidas
                                      .map(
                                        (actividad) =>
                                          `- ${actividad}`
                                      )
                                      .join("\n")}`
                                  );
                                }

                                const insertado =
                                  insertarEnFila(
                                    "nic",
                                    bloques.join("\n")
                                  );

                                if (insertado) {
                                  setItemExpandido(null);
                                }
                              }}
                              className="rounded-lg bg-[#1E433A] px-3 py-1.5 text-[11px] font-semibold text-[#FAF8F4] transition hover:bg-[#152924]"
                            >
                              + Insertar NIC ({cantidadMarcada} act.)
                            </button>

                          </div>

                        </div>
                      )}

                    </div>
                  );
                }
              )
            )}

          </div>
        </div>
      )}

      {/* Tabla PAE editable */}

      <div className="overflow-x-auto rounded-xl border border-[#D8D0C1]">

        <table className="w-full min-w-[900px] border-collapse text-left text-sm">

          <thead>
            <tr className="bg-[#152924] text-[#FAF8F4]">

              {[
                "NANDA",
                "NOC",
                "NIC",
                "Fundamento científico",
                "Evaluación",
              ].map((encabezado) => (
                <th
                  key={encabezado}
                  className="w-[20%] border-r border-[#2B4941] px-3 py-2.5 text-xs font-semibold"
                >
                  {encabezado}
                </th>
              ))}

              <th className="w-10 px-2 py-2.5 text-center text-xs font-semibold">
                <span className="sr-only">
                  Eliminar
                </span>
              </th>

            </tr>
          </thead>

          <tbody>
            {filas.map((fila) => {
              const activa =
                fila.id === idFilaDestino;

              const campos: {
                campo: CampoPae;
                placeholder: string;
              }[] = [
                {
                  campo: "nanda",
                  placeholder:
                    "Código, etiqueta, dominio, clase, Dx...",
                },
                {
                  campo: "noc",
                  placeholder:
                    "Código, etiqueta, indicadores, escala...",
                },
                {
                  campo: "nic",
                  placeholder:
                    "Código, etiqueta, actividades...",
                },
                {
                  campo: "fundamento",
                  placeholder:
                    "Base científica de las intervenciones...",
                },
                {
                  campo: "evaluacion",
                  placeholder:
                    "Resultado final y puntuación diana...",
                },
              ];

              return (
                <tr
                  key={fila.id}
                  onClick={() =>
                    setFilaActivaId(fila.id)
                  }
                  className={`border-t border-[#E5DFD3] align-top transition ${
                    activa
                      ? "bg-[#F4F1EA]/70"
                      : "bg-white"
                  }`}
                >

                  {campos.map(
                    ({ campo, placeholder }) => (
                      <td
                        key={campo}
                        className="border-r border-[#E5DFD3] p-1.5"
                      >

                        <textarea
                          value={fila[campo]}
                          onFocus={() =>
                            setFilaActivaId(fila.id)
                          }
                          onChange={(evento) =>
                            actualizarCelda(
                              fila.id,
                              campo,
                              evento.target.value
                            )
                          }
                          placeholder={placeholder}
                          rows={7}
                          className="w-full resize-y rounded-lg border border-transparent bg-white/80 p-2 text-xs text-[#1C2421] placeholder:text-[#9A9182] focus:border-[#1E433A] focus:bg-white focus:outline-none"
                        />

                      </td>
                    )
                  )}

                  <td className="p-1.5 text-center">

                    <button
                      type="button"
                      onClick={(evento) => {
                        evento.stopPropagation();
                        eliminarFila(fila.id);
                      }}
                      title="Eliminar fila"
                      className="mt-1 rounded-lg px-2 py-1 text-xs text-[#8C3B2B] transition hover:bg-[#FCECE8]"
                    >
                      ✕
                    </button>

                  </td>

                </tr>
              );
            })}
          </tbody>

        </table>
      </div>

    </section>
  );
}