"use client";

import { FormEvent, useMemo, useState } from "react";

export interface NocItem {
  codigo: string;
  resultado: string;
  dominio?: string;
  clase?: string;
  indicadores: string[];
  escala: string;
}

export interface NicItem {
  codigo: string;
  intervencion: string;
  dominio?: string;
  clase?: string;
  actividades: string[];
}

export interface DiagnosticoItem {
  codigo: string;
  etiqueta: string;
  dominio: string;
  clase: string;
  prioridad: string;
  estado: string;
  relacionadoCon: string;
  evidenciadoPor: string;
  noc: NocItem[];
  nic: NicItem[];
}

export interface PaeRecord {
  id: string;
  titulo: string;
  patologia: string;
  area: string;
  perfilPaciente: string;
  signosVitales: string;
  resumen: string;
  diagnosticosMedicos: string[];
  palabrasClave: string[];
  diagnosticos: DiagnosticoItem[];
}

interface PaeBuscadorProps {
  paes: PaeRecord[];
}

const CHIPS_EJEMPLO = [
  "ACV",
  "00030",
  "0402",
  "3350",
  "sonda vesical",
  "riesgo de infección",
  "hemiplejía",
];

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function textoDeDiagnostico(dx: DiagnosticoItem): string {
  const nocTexto = dx.noc
    .map(
      (n) =>
        `${n.codigo} ${n.resultado} ${n.dominio ?? ""} ${n.clase ?? ""} ${n.indicadores.join(" ")}`
    )
    .join(" ");
  const nicTexto = dx.nic
    .map(
      (n) =>
        `${n.codigo} ${n.intervencion} ${n.dominio ?? ""} ${n.clase ?? ""} ${n.actividades.join(" ")}`
    )
    .join(" ");

  return normalizar(
    `${dx.codigo} ${dx.etiqueta} ${dx.dominio} ${dx.clase} ${dx.relacionadoCon} ${dx.evidenciadoPor} ${nocTexto} ${nicTexto}`
  );
}

function estiloPrioridad(prioridad: string): string {
  switch (prioridad) {
    case "Alta":
      return "bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/40";
    case "Media":
      return "bg-[#E0F2FE] text-[#075985] border-[#38BDF8]/40";
    case "Baja":
      return "bg-[#DCFCE7] text-[#166534] border-[#4ADE80]/40";
    default:
      return "bg-[#F3EFE8] text-[#5C5549] border-[#DCD4C6]";
  }
}

function estiloEstado(estado: string): { label: string; classes: string } {
  if (estado === "completo") {
    return {
      label: "Desarrollo completo",
      classes: "bg-[#E3EFEA] text-[#1E433A] border-[#9EC0B5]",
    };
  }
  if (estado === "parcial") {
    return {
      label: "Vínculo NOC–NIC cargado",
      classes: "bg-[#EDF2F4] text-[#2C4A57] border-[#B6CAD3]",
    };
  }
  return {
    label: "Vista previa",
    classes: "bg-[#F5F1EA] text-[#6B6254] border-[#DFD8CB]",
  };
}

export default function PaeBuscador({ paes }: PaeBuscadorProps) {
  const [vista, setVista] = useState<"inicio" | "buscador">("inicio");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [avisoAcceso, setAvisoAcceso] = useState("");

  const [consulta, setConsulta] = useState("");
  const [areaSeleccionada, setAreaSeleccionada] = useState("Todas");
  const [estadoFiltro, setEstadoFiltro] = useState("Todos");
  const [paeActivoId, setPaeActivoId] = useState<string>(paes[0]?.id ?? "");

  const areasDisponibles = useMemo(() => {
    const unicas = Array.from(new Set(paes.map((p) => p.area)));
    return ["Todas", ...unicas];
  }, [paes]);

  const queryNormalizada = normalizar(consulta);

  const resultados = useMemo(() => {
    return paes.filter((pae) => {
      if (areaSeleccionada !== "Todas" && pae.area !== areaSeleccionada) {
        return false;
      }

      if (!queryNormalizada) return true;

      const textoGeneral = normalizar(
        [
          pae.id,
          pae.titulo,
          pae.patologia,
          pae.area,
          pae.perfilPaciente,
          pae.resumen,
          pae.diagnosticosMedicos.join(" "),
          pae.palabrasClave.join(" "),
        ].join(" ")
      );

      if (textoGeneral.includes(queryNormalizada)) return true;

      return pae.diagnosticos.some((dx) =>
        textoDeDiagnostico(dx).includes(queryNormalizada)
      );
    });
  }, [paes, areaSeleccionada, queryNormalizada]);

  const paeActivo = useMemo(() => {
    return (
      resultados.find((p) => p.id === paeActivoId) ?? resultados[0] ?? null
    );
  }, [resultados, paeActivoId]);

  const diagnosticosMostrados = useMemo(() => {
    if (!paeActivo) return [];

    const filtradosPorEstado = paeActivo.diagnosticos.filter((dx) => {
      if (estadoFiltro === "Todos") return true;
      return dx.estado === estadoFiltro;
    });

    if (!queryNormalizada) {
      return filtradosPorEstado.map((dx) => ({ dx, coincide: false }));
    }

    const mapeados = filtradosPorEstado.map((dx) => ({
      dx,
      coincide: textoDeDiagnostico(dx).includes(queryNormalizada),
    }));

    return [...mapeados].sort((a, b) => Number(b.coincide) - Number(a.coincide));
  }, [paeActivo, estadoFiltro, queryNormalizada]);

  const totalDiagnosticos = useMemo(
    () => paes.reduce((acc, p) => acc + p.diagnosticos.length, 0),
    [paes]
  );

  const coincidenciasEnActivo = diagnosticosMostrados.filter(
    (item) => item.coincide
  ).length;

  function limpiarFiltros() {
    setConsulta("");
    setAreaSeleccionada("Todas");
    setEstadoFiltro("Todos");
  }

  function manejarAcceso(e: FormEvent) {
    e.preventDefault();
    if (!correo.trim()) {
      setAvisoAcceso("Ingresa un correo o entra directo al buscador.");
      return;
    }
    setAvisoAcceso("");
    setVista("buscador");
  }

  // -------- VISTA 1: PORTADA EDITORIAL --------
  if (vista === "inicio") {
    return (
      <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#152924] text-[#FAF8F4]">
        {/* Líneas discretas de fondo (sin brillos neón) */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
          viewBox="0 0 1200 700"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M-80 560 C 200 440, 420 620, 680 480 S 1060 280, 1280 390"
            stroke="#D49A4A"
            strokeWidth="2"
          />
          <path
            d="M-60 610 C 240 500, 450 660, 740 520 S 1090 340, 1290 450"
            stroke="#FAF8F4"
            strokeWidth="1"
          />
          <circle cx="280" cy="210" r="140" stroke="#FAF8F4" strokeWidth="1" />
        </svg>

        {/* Barra superior minimalista */}
        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D49A4A]/50 bg-[#1E3A33] text-[#E6B873]">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 6v12" />
                <path d="M6 12h12" />
              </svg>
            </div>
            <div className="leading-tight">
              <p className="font-serif text-lg font-semibold tracking-tight text-[#FAF8F4]">
                PAE Clínico
              </p>
              <p className="text-xs text-[#B7C6C1]">
                Planes de cuidado y lenguaje enfermero
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setVista("buscador")}
            className="rounded-full border border-[#FAF8F4]/25 bg-[#FAF8F4]/10 px-4 py-2 text-xs font-medium text-[#FAF8F4] transition hover:bg-[#FAF8F4]/20"
          >
            Ir al buscador
          </button>
        </header>

        {/* Contenido principal en 2 columnas */}
        <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-6 py-10 md:py-14">
          <div className="grid w-full items-center gap-12 lg:grid-cols-12">
            {/* Columna izquierda: mensaje humano editorial */}
            <div className="lg:col-span-7">
              <span className="inline-block rounded-full border border-[#D49A4A]/40 bg-[#D49A4A]/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E9C182]">
                Enfermería · NANDA · NOC · NIC
              </span>

              <h1 className="mt-6 font-serif text-4xl font-normal leading-[1.12] tracking-tight text-[#FAF8F4] sm:text-5xl md:text-6xl">
                Cuidar bien
                <br />
                <em className="font-normal italic text-[#E6B873]">
                  también es razonar.
                </em>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#C9D6D1]">
                Una biblioteca educativa pensada para estudiantes y colegas de
                enfermería. Consulta casos reales anonimizados con diagnósticos
                NANDA, resultados NOC, indicadores e intervenciones NIC con
                actividades adaptadas.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-[#FAF8F4]/15 pt-6 text-sm text-[#B7C6C1]">
                <div>
                  <p className="font-serif text-2xl font-semibold text-[#FAF8F4]">
                    {paes.length}
                  </p>
                  <p className="text-xs">
                    {paes.length === 1
                      ? "Caso clínico inicial"
                      : "Casos clínicos cargados"}
                  </p>
                </div>
                <div className="h-8 w-px bg-[#FAF8F4]/15" aria-hidden="true" />
                <div>
                  <p className="font-serif text-2xl font-semibold text-[#FAF8F4]">
                    {totalDiagnosticos}
                  </p>
                  <p className="text-xs">Diagnósticos indexados</p>
                </div>
                <div className="h-8 w-px bg-[#FAF8F4]/15" aria-hidden="true" />
                <div>
                  <p className="text-xs leading-snug">
                    Enfoque propio:
                    <br />
                    <span className="text-[#E6B873]">
                      Dx · NOC · Indicadores · NIC
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Columna derecha: tarjeta limpia de acceso */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-[#FAF8F4] p-7 text-[#1C2421] shadow-2xl shadow-black/25 sm:p-8">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6EFEA] text-[#1E433A]">
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </span>
                  <h2 className="text-lg font-semibold text-[#152924]">
                    Iniciar sesión
                  </h2>
                </div>
                <p className="mt-1.5 text-xs text-[#645C4E]">
                  Accede a tu espacio o explora el buscador directamente.
                </p>

                <form onSubmit={manejarAcceso} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="correo-pae"
                      className="block text-xs font-medium text-[#3A352D]"
                    >
                      Correo electrónico
                    </label>
                    <input
                      id="correo-pae"
                      type="email"
                      value={correo}
                      onChange={(e) => {
                        setCorreo(e.target.value);
                        if (avisoAcceso) setAvisoAcceso("");
                      }}
                      placeholder="tu.correo@ejemplo.com"
                      className="mt-1.5 w-full rounded-xl border border-[#D8D0C1] bg-white px-3.5 py-2.5 text-sm text-[#1C2421] placeholder:text-[#9A9182] focus:border-[#1E433A] focus:outline-none focus:ring-2 focus:ring-[#1E433A]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="clave-pae"
                      className="block text-xs font-medium text-[#3A352D]"
                    >
                      Contraseña
                    </label>
                    <input
                      id="clave-pae"
                      type="password"
                      value={clave}
                      onChange={(e) => setClave(e.target.value)}
                      placeholder="••••••••"
                      className="mt-1.5 w-full rounded-xl border border-[#D8D0C1] bg-white px-3.5 py-2.5 text-sm text-[#1C2421] placeholder:text-[#9A9182] focus:border-[#1E433A] focus:outline-none focus:ring-2 focus:ring-[#1E433A]/20"
                    />
                  </div>

                  {avisoAcceso && (
                    <p className="text-xs font-medium text-[#92400E]">
                      {avisoAcceso}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#1E433A] px-4 py-3 text-sm font-semibold text-[#FAF8F4] transition hover:bg-[#16332C]"
                  >
                    Entrar a PAE Clínico
                  </button>
                </form>

                <div className="my-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#E5DFD3]" />
                  <span className="text-[11px] text-[#7D7465]">o</span>
                  <div className="h-px flex-1 bg-[#E5DFD3]" />
                </div>

                <button
                  type="button"
                  onClick={() => setVista("buscador")}
                  className="w-full rounded-xl border border-[#CFC6B5] bg-white px-4 py-2.5 text-sm font-medium text-[#1E433A] transition hover:bg-[#F3EFE7]"
                >
                  Explorar buscador sin cuenta →
                </button>

                <p className="mt-5 text-center text-[11px] leading-relaxed text-[#7D7465]">
                  Modo prototipo: el acceso con cuentas se activará cuando
                  conectemos la base de datos.
                </p>
              </div>
            </div>
          </div>
        </main>

        <footer className="relative z-10 mx-auto w-full max-w-6xl px-6 py-5 text-xs text-[#9BB0A9]">
          PAE Clínico · Herramienta educativa con casos anonimizados. El
          fundamento científico queda a criterio de cada estudiante.
        </footer>
      </div>
    );
  }

  // -------- VISTA 2: BUSCADOR PAE --------
  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1C2421]">
      {/* Barra superior */}
      <header className="border-b border-[#E5DFD3] bg-[#FAF8F4]/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <button
            type="button"
            onClick={() => setVista("inicio")}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1E433A] text-[#FAF8F4] shadow-sm">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 6v12" />
                <path d="M6 12h12" />
              </svg>
            </div>
            <div>
              <p className="font-serif text-xl font-semibold tracking-tight text-[#1E433A]">
                PAE Clínico
              </p>
              <p className="text-xs text-[#645C4E]">
                Buscador educativo NANDA · NOC · NIC
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="rounded-full border border-[#D8D0C1] bg-white px-3 py-1 text-[#4A4439]">
              v0.1 · {paes.length}{" "}
              {paes.length === 1 ? "caso cargado" : "casos cargados"}
            </span>
            <span className="rounded-full border border-[#9EC0B5] bg-[#E3EFEA] px-3 py-1 text-[#1E433A]">
              {totalDiagnosticos} diagnósticos indexados
            </span>
            <button
              type="button"
              onClick={() => setVista("inicio")}
              className="rounded-full border border-[#D8D0C1] bg-white px-3 py-1 text-[#4A4439] transition hover:border-[#1E433A]"
            >
              Volver a portada
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 md:py-10">
        {/* Portada + Buscador */}
        <section className="rounded-3xl border border-[#E5DFD3] bg-[#F3EFE7] p-6 shadow-sm md:p-8 print:hidden">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1E433A]">
              Proceso de Atención de Enfermería
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight text-[#1C2421] md:text-4xl">
              Encuentra planes de cuidado razonados a partir de casos reales
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#575044] md:text-base">
              Busca por patología, síntoma, código o etiqueta NANDA, resultado
              NOC, intervención NIC o dispositivo clínico. Todos los casos se
              publican anonimizados con actividades redactadas y adaptadas.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <svg
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#6B6254]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="search"
                value={consulta}
                onChange={(e) => setConsulta(e.target.value)}
                placeholder="Ej: ACV, 00030, 0402, 3350, sonda vesical, hemiplejía..."
                aria-label="Buscar en la biblioteca PAE"
                className="w-full rounded-2xl border border-[#D7CFC0] bg-white py-3.5 pl-12 pr-4 text-sm text-[#1C2421] placeholder:text-[#8A8172] focus:border-[#1E433A] focus:outline-none focus:ring-2 focus:ring-[#1E433A]/20"
              />
            </div>

            <select
              value={areaSeleccionada}
              onChange={(e) => setAreaSeleccionada(e.target.value)}
              aria-label="Filtrar por área clínica"
              className="rounded-2xl border border-[#D7CFC0] bg-white px-4 py-3.5 text-sm text-[#1C2421] focus:border-[#1E433A] focus:outline-none focus:ring-2 focus:ring-[#1E433A]/20"
            >
              {areasDisponibles.map((area) => (
                <option key={area} value={area}>
                  {area === "Todas" ? "Todas las áreas" : area}
                </option>
              ))}
            </select>

            {(consulta ||
              areaSeleccionada !== "Todas" ||
              estadoFiltro !== "Todos") && (
              <button
                type="button"
                onClick={limpiarFiltros}
                className="rounded-2xl border border-[#CFC6B5] bg-transparent px-4 py-3.5 text-sm font-medium text-[#4D473C] transition hover:bg-white"
              >
                Limpiar
              </button>
            )}
          </div>

          {/* Ejemplos clicables */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#6B6254]">
              Prueba buscar:
            </span>
            {CHIPS_EJEMPLO.map((chip) => {
              const activo = normalizar(consulta) === normalizar(chip);
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setConsulta(chip)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    activo
                      ? "border-[#1E433A] bg-[#1E433A] text-white"
                      : "border-[#D8D0C1] bg-white text-[#4A4439] hover:border-[#1E433A]/60"
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>
        </section>

        {/* Estado vacío */}
        {!paeActivo ? (
          <section className="mt-8 rounded-3xl border border-dashed border-[#D3CBB9] bg-white p-10 text-center">
            <h2 className="font-serif text-xl font-semibold text-[#1C2421]">
              Sin resultados para &ldquo;{consulta}&rdquo;
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#645C4E]">
              Actualmente hay {paes.length}{" "}
              {paes.length === 1 ? "caso cargado" : "casos cargados"} en la
              biblioteca. Prueba con otro término o limpia los filtros.
            </p>
            <button
              type="button"
              onClick={limpiarFiltros}
              className="mt-5 rounded-xl bg-[#1E433A] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#17352E]"
            >
              Ver casos disponibles
            </button>
          </section>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            {/* Lista lateral de casos */}
            <aside className="space-y-3 lg:col-span-4 print:hidden">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#645C4E]">
                  Biblioteca ({resultados.length})
                </h2>
              </div>

              {resultados.map((pae) => {
                const seleccionado = pae.id === paeActivo.id;
                const completos = pae.diagnosticos.filter(
                  (d) => d.estado === "completo"
                ).length;

                return (
                  <button
                    key={pae.id}
                    type="button"
                    onClick={() => setPaeActivoId(pae.id)}
                    className={`w-full rounded-2xl border p-5 text-left transition ${
                      seleccionado
                        ? "border-[#1E433A] bg-white shadow-sm ring-1 ring-[#1E433A]/15"
                        : "border-[#E5DFD3] bg-[#FDFCF9] hover:border-[#B9B09F]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#1E433A]">
                        {pae.id}
                      </span>
                      <span className="rounded-full bg-[#F3EFE7] px-2.5 py-0.5 text-[11px] font-medium text-[#5C5549]">
                        {pae.area}
                      </span>
                    </div>
                    <h3 className="mt-2 font-serif text-lg font-semibold leading-snug text-[#1C2421]">
                      {pae.titulo}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#645C4E]">
                      {pae.resumen}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-medium text-[#4D473C]">
                      <span className="rounded-md bg-[#F3EFE7] px-2 py-1">
                        {pae.diagnosticos.length} NANDA
                      </span>
                      <span className="rounded-md bg-[#E3EFEA] px-2 py-1 text-[#1E433A]">
                        {completos} completo{completos === 1 ? "" : "s"}
                      </span>
                    </div>
                  </button>
                );
              })}

              <div className="rounded-2xl border border-dashed border-[#D7CFC0] bg-[#F7F3EC] p-4 text-xs leading-relaxed text-[#645C4E]">
                <p className="font-semibold text-[#4A4439]">
                  Enfoque académico de la biblioteca
                </p>
                <p className="mt-1">
                  Cada plan muestra únicamente diagnósticos NANDA, resultados
                  NOC, indicadores, intervenciones NIC y actividades. El
                  fundamento científico queda a criterio de cada estudiante.
                </p>
              </div>
            </aside>

            {/* Ficha detallada del PAE seleccionado */}
            <article className="space-y-6 lg:col-span-8">
              <div className="rounded-3xl border border-[#E5DFD3] bg-white p-6 shadow-sm md:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#1E433A] px-3 py-1 font-mono text-xs font-semibold text-white">
                        {paeActivo.id}
                      </span>
                      <span className="rounded-full bg-[#F3EFE7] px-3 py-1 text-xs font-medium text-[#575044]">
                        {paeActivo.area}
                      </span>
                    </div>
                    <h2 className="mt-3 font-serif text-2xl font-semibold text-[#1C2421] md:text-3xl">
                      {paeActivo.patologia}
                    </h2>
                    <p className="mt-1 text-sm text-[#645C4E]">
                      {paeActivo.perfilPaciente}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#D7CFC0] bg-[#FAF8F4] px-4 py-2 text-xs font-semibold text-[#1E433A] transition hover:bg-[#EFEAE0] print:hidden"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M6 9V2h12v7" />
                      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                      <path d="M6 14h12v8H6z" />
                    </svg>
                    Imprimir / Guardar PDF
                  </button>
                </div>

                {/* Signos vitales y diagnósticos médicos */}
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-[#EBE5DA] bg-[#FAF8F4] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6254]">
                      Valoración y signos vitales
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[#2F2B24]">
                      {paeActivo.signosVitales}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#EBE5DA] bg-[#FAF8F4] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6254]">
                      Diagnósticos médicos / comorbilidades
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {paeActivo.diagnosticosMedicos.map((dxMed) => (
                        <span
                          key={dxMed}
                          className="rounded-lg border border-[#E0D8C9] bg-white px-2.5 py-1 text-xs text-[#3F392F]"
                        >
                          {dxMed}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Encabezado y filtros de diagnósticos */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#1C2421]">
                    Planes de cuidado NANDA · NOC · NIC (
                    {diagnosticosMostrados.length})
                  </h3>
                  {queryNormalizada && coincidenciasEnActivo > 0 && (
                    <p className="text-xs font-medium text-[#1E433A]">
                      {coincidenciasEnActivo} diagnóstico
                      {coincidenciasEnActivo === 1 ? "" : "s"} coinciden con
                      &ldquo;{consulta}&rdquo; y aparecen primero.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 print:hidden">
                  {[
                    { value: "Todos", label: "Todos" },
                    { value: "completo", label: "Completos" },
                    { value: "parcial", label: "Con NOC–NIC" },
                    { value: "resumen", label: "Vista previa" },
                  ].map((opcion) => (
                    <button
                      key={opcion.value}
                      type="button"
                      onClick={() => setEstadoFiltro(opcion.value)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        estadoFiltro === opcion.value
                          ? "border-[#1E433A] bg-[#1E433A] text-white"
                          : "border-[#D8D0C1] bg-white text-[#575044] hover:border-[#1E433A]/50"
                      }`}
                    >
                      {opcion.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tarjetas NANDA -> NOC -> NIC */}
              <div className="space-y-4">
                {diagnosticosMostrados.map(({ dx, coincide }) => {
                  const estadoInfo = estiloEstado(dx.estado);

                  return (
                    <section
                      key={dx.codigo}
                      className={`rounded-2xl border bg-white p-5 transition md:p-6 ${
                        coincide
                          ? "border-[#1E433A] ring-2 ring-[#1E433A]/15"
                          : "border-[#E5DFD3]"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-[#1E433A] px-2.5 py-1 font-mono text-xs font-semibold text-white">
                            NANDA {dx.codigo}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${estiloPrioridad(dx.prioridad)}`}
                          >
                            Prioridad: {dx.prioridad}
                          </span>
                          {coincide && (
                            <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-semibold text-[#92400E]">
                              Coincidencia
                            </span>
                          )}
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${estadoInfo.classes}`}
                        >
                          {estadoInfo.label}
                        </span>
                      </div>

                      <h4 className="mt-3 font-serif text-xl font-semibold text-[#1C2421]">
                        {dx.etiqueta}
                      </h4>

                      {dx.dominio !== "Pendiente de importar" && (
                        <p className="mt-1 text-xs text-[#6B6254]">
                          Dominio: {dx.dominio} · Clase: {dx.clase}
                        </p>
                      )}

                      {(dx.relacionadoCon || dx.evidenciadoPor) && (
                        <div className="mt-4 space-y-2 rounded-xl bg-[#FAF8F4] p-4 text-sm text-[#2F2B24]">
                          {dx.relacionadoCon && (
                            <p>
                              <span className="font-semibold text-[#1E433A]">
                                Relacionado con:
                              </span>{" "}
                              {dx.relacionadoCon}
                            </p>
                          )}
                          {dx.evidenciadoPor && (
                            <p>
                              <span className="font-semibold text-[#1E433A]">
                                Evidenciado por:
                              </span>{" "}
                              {dx.evidenciadoPor}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Bloques NOC y NIC */}
                      {(dx.noc.length > 0 || dx.nic.length > 0) && (
                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                          <div className="rounded-xl border border-[#DCE6E2] bg-[#F4F8F6] p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1E433A]">
                              Resultados NOC
                            </p>
                            <div className="mt-2 space-y-3">
                              {dx.noc.map((n) => (
                                <div key={n.codigo} className="text-sm">
                                  <p className="font-semibold text-[#1C2421]">
                                    <span className="font-mono text-xs text-[#1E433A]">
                                      {n.codigo}
                                    </span>{" "}
                                    — {n.resultado}
                                  </p>
                                  {(n.dominio || n.clase) && (
                                    <p className="mt-0.5 text-[11px] text-[#5E6864]">
                                      {n.dominio && `Dominio: ${n.dominio}`}
                                      {n.dominio && n.clase && " · "}
                                      {n.clase && `Clase: ${n.clase}`}
                                    </p>
                                  )}
                                  {n.indicadores.length > 0 && (
                                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#434A47]">
                                      {n.indicadores.map((ind) => (
                                        <li key={ind}>{ind}</li>
                                      ))}
                                    </ul>
                                  )}
                                  {n.escala && (
                                    <p className="mt-1.5 text-xs text-[#5E6864]">
                                      Escala: {n.escala}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="rounded-xl border border-[#E8DEC9] bg-[#FCF8EF] p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C580E]">
                              Intervenciones NIC y actividades propias
                            </p>
                            <div className="mt-2 space-y-3">
                              {dx.nic.map((n) => (
                                <div key={n.codigo} className="text-sm">
                                  <p className="font-semibold text-[#1C2421]">
                                    <span className="font-mono text-xs text-[#8C580E]">
                                      {n.codigo}
                                    </span>{" "}
                                    — {n.intervencion}
                                  </p>
                                  {(n.dominio || n.clase) && (
                                    <p className="mt-0.5 text-[11px] text-[#73695A]">
                                      {n.dominio && `Dominio: ${n.dominio}`}
                                      {n.dominio && n.clase && " · "}
                                      {n.clase && `Clase: ${n.clase}`}
                                    </p>
                                  )}
                                  {n.actividades.length > 0 ? (
                                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#463F34]">
                                      {n.actividades.map((act) => (
                                        <li key={act} className="flex gap-2">
                                          <span
                                            aria-hidden="true"
                                            className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B45309]"
                                          />
                                          <span>{act}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  ) : (
                                    <p className="mt-1.5 text-xs italic text-[#73695A]">
                                      Actividades pendientes de carga.
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {dx.noc.length === 0 && dx.nic.length === 0 && (
                        <p className="mt-4 rounded-xl border border-dashed border-[#DDD5C7] bg-[#FAF8F4] px-4 py-3 text-xs text-[#6B6254]">
                          Diagnóstico registrado en el caso clínico. Los
                          vínculos NOC, indicadores, intervenciones NIC y
                          actividades están pendientes de carga.
                        </p>
                      )}
                    </section>
                  );
                })}
              </div>
            </article>
          </div>
        )}
      </main>

      <footer className="mt-12 border-t border-[#E5DFD3] bg-[#F3EFE7] px-5 py-6">
        <div className="mx-auto max-w-6xl space-y-2 text-xs leading-relaxed text-[#645C4E]">
          <p className="font-semibold text-[#1E433A]">
            Aviso académico y legal
          </p>
          <p>
            PAE Clínico es una herramienta educativa de apoyo al razonamiento
            enfermero basada en casos anonimizados y actividades propias
            adaptadas por el autor. Los códigos y etiquetas NANDA-I, NOC y NIC
            se incluyen únicamente como referencia académica; no reemplazan las
            publicaciones oficiales licenciadas ni el juicio clínico
            profesional.
          </p>
        </div>
      </footer>
    </div>
  );
}