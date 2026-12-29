"use client";

import LienzoPae from "./LienzoPae";
import MiCuenta from "./MiCuenta";
import PremiumPlanes from "./PremiumPlanes";
import { crearSupabaseBrowser } from "../lib/supabase-ssr-browser";
import { FormEvent, useMemo, useState, useEffect } from "react";

const supabase = crearSupabaseBrowser();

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

export interface EstadoPremiumCliente {
  esPremium: boolean;
  plan: string | null;
  vence: string | null;
}

interface PaeBuscadorProps {
  paes: PaeRecord[];
  estadoPremium?: EstadoPremiumCliente;
}

type SalaId = "planes" | "nanda" | "noc" | "nic" | "biblioteca" | "lienzo";

interface SugerenciaItem {
  tipo: "PAE" | "NANDA" | "NOC" | "NIC";
  codigo: string;
  titulo: string;
  subtitulo: string;
  paeId?: string;
}

interface NandaBibliotecaItem {
  codigo: string;
  etiqueta: string;
  dominio: string;
  clase: string;
  prioridad: string;
  relacionadoCon: string;
  evidenciadoPor: string;
  casos: Array<{ id: string; titulo: string }>;
  noc: NocItem[];
  nic: NicItem[];
}

interface NocCatalogoItem {
  codigo: string;
  resultado: string;
  dominio: string;
  clase: string;
  indicadores: string[];
  escala: string;
  nandas: Array<{ codigo: string; etiqueta: string }>;
  casos: Array<{ id: string; titulo: string }>;
}

interface NicCatalogoItem {
  codigo: string;
  intervencion: string;
  dominio: string;
  clase: string;
  actividades: string[];
  nandas: Array<{ codigo: string; etiqueta: string }>;
  casos: Array<{ id: string; titulo: string }>;
}

const CHIPS_EJEMPLO = [
  "ACV",
  "00030",
  "0402",
  "3350",
  "00004",
  "6550",
  "hipertermia",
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

function estiloBadgeTipo(tipo: SugerenciaItem["tipo"]): string {
  switch (tipo) {
    case "PAE":
      return "bg-[#152924] text-[#FAF8F4]";
    case "NANDA":
      return "bg-[#1E433A] text-white";
    case "NOC":
      return "bg-[#DCE6E2] text-[#1E433A]";
    case "NIC":
      return "bg-[#FEF3C7] text-[#8C580E]";
  }
}

export default function PaeBuscador({
  paes,
  estadoPremium = { esPremium: false, plan: null, vence: null },
}: PaeBuscadorProps) {
  const [vista, setVista] = useState<"inicio" | "buscador" | "premium" | "cuenta">("inicio");
  const [sala, setSala] = useState<SalaId>("planes");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [avisoAcceso, setAvisoAcceso] = useState("");
  const [modoAcceso, setModoAcceso] = useState<"login" | "registro">("login");
  const [cargandoAcceso, setCargandoAcceso] = useState(false);
  const [usuarioCorreo, setUsuarioCorreo] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user?.email) {
        setUsuarioCorreo(data.session.user.email);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUsuarioCorreo(session?.user?.email ?? null);
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const [consulta, setConsulta] = useState("");
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
  const [areaSeleccionada, setAreaSeleccionada] = useState("Todas");
  const [estadoFiltro, setEstadoFiltro] = useState("Todos");
  const [paeActivoId, setPaeActivoId] = useState<string>(paes[0]?.id ?? "");

  const areasDisponibles = useMemo(() => {
    const unicas = Array.from(new Set(paes.map((p) => p.area)));
    return ["Todas", ...unicas];
  }, [paes]);

  const queryNormalizada = normalizar(consulta);

  // -------- CATÁLOGOS ÚNICOS (NANDA, NOC, NIC Y BIBLIOTECA) --------
  const nandaBiblioteca = useMemo<NandaBibliotecaItem[]>(() => {
    const mapa = new Map<
      string,
      {
        codigo: string;
        etiqueta: string;
        dominio: string;
        clase: string;
        prioridad: string;
        relacionadoCon: string;
        evidenciadoPor: string;
        casosMap: Map<string, string>;
        nocMap: Map<string, NocItem>;
        nicMap: Map<string, NicItem>;
      }
    >();

    for (const pae of paes) {
      for (const dx of pae.diagnosticos) {
        let entry = mapa.get(dx.codigo);
        if (!entry) {
          entry = {
            codigo: dx.codigo,
            etiqueta: dx.etiqueta,
            dominio: dx.dominio,
            clase: dx.clase,
            prioridad: dx.prioridad,
            relacionadoCon: dx.relacionadoCon,
            evidenciadoPor: dx.evidenciadoPor,
            casosMap: new Map(),
            nocMap: new Map(),
            nicMap: new Map(),
          };
          mapa.set(dx.codigo, entry);
        }

        entry.casosMap.set(pae.id, pae.titulo);
        if (
          entry.dominio === "Pendiente de importar" &&
          dx.dominio !== "Pendiente de importar"
        ) {
          entry.dominio = dx.dominio;
          entry.clase = dx.clase;
        }
        if (!entry.relacionadoCon && dx.relacionadoCon) {
          entry.relacionadoCon = dx.relacionadoCon;
        }
        if (!entry.evidenciadoPor && dx.evidenciadoPor) {
          entry.evidenciadoPor = dx.evidenciadoPor;
        }

        for (const n of dx.noc) {
          const prev = entry.nocMap.get(n.codigo);
          if (!prev) {
            entry.nocMap.set(n.codigo, {
              ...n,
              indicadores: [...n.indicadores],
            });
          } else {
            const inds = Array.from(
              new Set([...prev.indicadores, ...n.indicadores])
            );
            entry.nocMap.set(n.codigo, {
              ...prev,
              dominio: prev.dominio || n.dominio,
              clase: prev.clase || n.clase,
              escala: prev.escala || n.escala,
              indicadores: inds,
            });
          }
        }

        for (const n of dx.nic) {
          const prev = entry.nicMap.get(n.codigo);
          if (!prev) {
            entry.nicMap.set(n.codigo, {
              ...n,
              actividades: [...n.actividades],
            });
          } else {
            const acts = Array.from(
              new Set([...prev.actividades, ...n.actividades])
            );
            entry.nicMap.set(n.codigo, {
              ...prev,
              dominio: prev.dominio || n.dominio,
              clase: prev.clase || n.clase,
              actividades: acts,
            });
          }
        }
      }
    }

    return Array.from(mapa.values())
      .map((item) => ({
        codigo: item.codigo,
        etiqueta: item.etiqueta,
        dominio: item.dominio,
        clase: item.clase,
        prioridad: item.prioridad,
        relacionadoCon: item.relacionadoCon,
        evidenciadoPor: item.evidenciadoPor,
        casos: Array.from(item.casosMap.entries()).map(([id, titulo]) => ({
          id,
          titulo,
        })),
        noc: Array.from(item.nocMap.values()),
        nic: Array.from(item.nicMap.values()),
      }))
      .sort((a, b) => a.codigo.localeCompare(b.codigo));
  }, [paes]);

  const nocCatalogo = useMemo<NocCatalogoItem[]>(() => {
    const mapa = new Map<
      string,
      {
        codigo: string;
        resultado: string;
        dominio: string;
        clase: string;
        indicadoresSet: Set<string>;
        escala: string;
        nandasMap: Map<string, string>;
        casosMap: Map<string, string>;
      }
    >();

    for (const pae of paes) {
      for (const dx of pae.diagnosticos) {
        for (const n of dx.noc) {
          let entry = mapa.get(n.codigo);
          if (!entry) {
            entry = {
              codigo: n.codigo,
              resultado: n.resultado,
              dominio: n.dominio ?? "",
              clase: n.clase ?? "",
              indicadoresSet: new Set(),
              escala: n.escala,
              nandasMap: new Map(),
              casosMap: new Map(),
            };
            mapa.set(n.codigo, entry);
          }
          if (!entry.dominio && n.dominio) entry.dominio = n.dominio;
          if (!entry.clase && n.clase) entry.clase = n.clase;
          if (!entry.escala && n.escala) entry.escala = n.escala;
          n.indicadores.forEach((ind) => entry!.indicadoresSet.add(ind));
          entry.nandasMap.set(dx.codigo, dx.etiqueta);
          entry.casosMap.set(pae.id, pae.titulo);
        }
      }
    }

    return Array.from(mapa.values())
      .map((item) => ({
        codigo: item.codigo,
        resultado: item.resultado,
        dominio: item.dominio,
        clase: item.clase,
        indicadores: Array.from(item.indicadoresSet),
        escala: item.escala,
        nandas: Array.from(item.nandasMap.entries()).map(
          ([codigo, etiqueta]) => ({ codigo, etiqueta })
        ),
        casos: Array.from(item.casosMap.entries()).map(([id, titulo]) => ({
          id,
          titulo,
        })),
      }))
      .sort((a, b) => a.codigo.localeCompare(b.codigo));
  }, [paes]);

  const nicCatalogo = useMemo<NicCatalogoItem[]>(() => {
    const mapa = new Map<
      string,
      {
        codigo: string;
        intervencion: string;
        dominio: string;
        clase: string;
        actividadesSet: Set<string>;
        nandasMap: Map<string, string>;
        casosMap: Map<string, string>;
      }
    >();

    for (const pae of paes) {
      for (const dx of pae.diagnosticos) {
        for (const n of dx.nic) {
          let entry = mapa.get(n.codigo);
          if (!entry) {
            entry = {
              codigo: n.codigo,
              intervencion: n.intervencion,
              dominio: n.dominio ?? "",
              clase: n.clase ?? "",
              actividadesSet: new Set(),
              nandasMap: new Map(),
              casosMap: new Map(),
            };
            mapa.set(n.codigo, entry);
          }
          if (!entry.dominio && n.dominio) entry.dominio = n.dominio;
          if (!entry.clase && n.clase) entry.clase = n.clase;
          n.actividades.forEach((act) => entry!.actividadesSet.add(act));
          entry.nandasMap.set(dx.codigo, dx.etiqueta);
          entry.casosMap.set(pae.id, pae.titulo);
        }
      }
    }

    return Array.from(mapa.values())
      .map((item) => ({
        codigo: item.codigo,
        intervencion: item.intervencion,
        dominio: item.dominio,
        clase: item.clase,
        actividades: Array.from(item.actividadesSet),
        nandas: Array.from(item.nandasMap.entries()).map(
          ([codigo, etiqueta]) => ({ codigo, etiqueta })
        ),
        casos: Array.from(item.casosMap.entries()).map(([id, titulo]) => ({
          id,
          titulo,
        })),
      }))
      .sort((a, b) => a.codigo.localeCompare(b.codigo));
  }, [paes]);

  // -------- SUGERENCIAS DEL BUSCADOR (AUTOCOMPLETADO) --------
  const sugerencias = useMemo<SugerenciaItem[]>(() => {
    if (!queryNormalizada) return [];

    const items: SugerenciaItem[] = [];

    if (sala === "planes") for (const pae of paes) {
      const txt = normalizar(
        `${pae.id} ${pae.titulo} ${pae.patologia} ${pae.area} ${pae.palabrasClave.join(" ")}`
      );
      if (txt.includes(queryNormalizada)) {
        items.push({
          tipo: "PAE",
          codigo: pae.id,
          titulo: pae.titulo,
          subtitulo: `${pae.area} · ${pae.diagnosticos.length} diagnósticos`,
          paeId: pae.id,
        });
      }
    }

    if (sala === "nanda" || sala === "biblioteca") for (const dx of nandaBiblioteca) {
      const txt = normalizar(
        `${dx.codigo} ${dx.etiqueta} ${dx.dominio} ${dx.clase}`
      );
      if (txt.includes(queryNormalizada)) {
        items.push({
          tipo: "NANDA",
          codigo: dx.codigo,
          titulo: dx.etiqueta,
          subtitulo: `${dx.noc.length} NOC · ${dx.nic.length} NIC · ${dx.casos.length} ${dx.casos.length === 1 ? "caso" : "casos"}`,
        });
      }
    }

    if (sala === "noc") for (const n of nocCatalogo) {
      const txt = normalizar(
        `${n.codigo} ${n.resultado} ${n.dominio} ${n.clase} ${n.indicadores.join(" ")}`
      );
      if (txt.includes(queryNormalizada)) {
        items.push({
          tipo: "NOC",
          codigo: n.codigo,
          titulo: n.resultado,
          subtitulo: `${n.indicadores.length} indicadores · ${n.nandas.length} NANDA`,
        });
      }
    }

    if (sala === "nic") for (const n of nicCatalogo) {
      const txt = normalizar(
        `${n.codigo} ${n.intervencion} ${n.dominio} ${n.clase}`
      );
      if (txt.includes(queryNormalizada)) {
        items.push({
          tipo: "NIC",
          codigo: n.codigo,
          titulo: n.intervencion,
          subtitulo: `${n.actividades.length} actividades · ${n.nandas.length} NANDA`,
        });
      }
    }

    // Priorizar coincidencias exactas o que empiezan con el código
    items.sort((a, b) => {
      const aExacto = normalizar(a.codigo) === queryNormalizada ? 0 : 1;
      const bExacto = normalizar(b.codigo) === queryNormalizada ? 0 : 1;
      if (aExacto !== bExacto) return aExacto - bExacto;
      const aEmpieza = normalizar(a.codigo).startsWith(queryNormalizada)
        ? 0
        : 1;
      const bEmpieza = normalizar(b.codigo).startsWith(queryNormalizada)
        ? 0
        : 1;
      return aEmpieza - bEmpieza;
    });

    return items.slice(0, 10);
  }, [queryNormalizada, sala, paes, nandaBiblioteca, nocCatalogo, nicCatalogo]);

  // -------- FILTRADO POR SALA --------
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

  const nandasFiltrados = useMemo(() => {
    if (!queryNormalizada) return nandaBiblioteca;
    return nandaBiblioteca.filter((dx) => {
      const nocTxt = dx.noc
        .map(
          (n) =>
            `${n.codigo} ${n.resultado} ${n.dominio ?? ""} ${n.clase ?? ""} ${n.indicadores.join(" ")}`
        )
        .join(" ");
      const nicTxt = dx.nic
        .map(
          (n) =>
            `${n.codigo} ${n.intervencion} ${n.dominio ?? ""} ${n.clase ?? ""} ${n.actividades.join(" ")}`
        )
        .join(" ");
      return normalizar(
        `${dx.codigo} ${dx.etiqueta} ${dx.dominio} ${dx.clase} ${dx.relacionadoCon} ${dx.evidenciadoPor} ${nocTxt} ${nicTxt}`
      ).includes(queryNormalizada);
    });
  }, [nandaBiblioteca, queryNormalizada]);

  const nocsFiltrados = useMemo(() => {
    if (!queryNormalizada) return nocCatalogo;
    return nocCatalogo.filter((n) =>
      normalizar(
        `${n.codigo} ${n.resultado} ${n.dominio} ${n.clase} ${n.indicadores.join(" ")} ${n.nandas.map((d) => `${d.codigo} ${d.etiqueta}`).join(" ")}`
      ).includes(queryNormalizada)
    );
  }, [nocCatalogo, queryNormalizada]);

  const nicsFiltrados = useMemo(() => {
    if (!queryNormalizada) return nicCatalogo;
    return nicCatalogo.filter((n) =>
      normalizar(
        `${n.codigo} ${n.intervencion} ${n.dominio} ${n.clase} ${n.actividades.join(" ")} ${n.nandas.map((d) => `${d.codigo} ${d.etiqueta}`).join(" ")}`
      ).includes(queryNormalizada)
    );
  }, [nicCatalogo, queryNormalizada]);

  const totalDiagnosticos = useMemo(
    () => paes.reduce((acc, p) => acc + p.diagnosticos.length, 0),
    [paes]
  );

  const coincidenciasEnActivo = diagnosticosMostrados.filter(
    (item) => item.coincide
  ).length;

  function limpiarFiltros() {
    setConsulta("");
    setMostrarSugerencias(false);
    setAreaSeleccionada("Todas");
    setEstadoFiltro("Todos");
  }

  function seleccionarSugerencia(item: SugerenciaItem) {
    setConsulta(item.codigo);
    setMostrarSugerencias(false);

    if (item.tipo === "PAE" && item.paeId) {
      setSala("planes");
      setPaeActivoId(item.paeId);
      setAreaSeleccionada("Todas");
    } else if (item.tipo === "NANDA") {
      setSala("biblioteca");
    } else if (item.tipo === "NOC") {
      setSala("noc");
    } else if (item.tipo === "NIC") {
      setSala("nic");
    }
  }

  function abrirEnSala(nuevaSala: SalaId, codigo?: string) {
    setSala(nuevaSala);
    if (codigo) {
      setConsulta(codigo);
    }
    setMostrarSugerencias(false);
  }

  async function manejarAcceso(e: FormEvent) {
    e.preventDefault();
    if (!correo.trim() || !clave.trim()) {
      setAvisoAcceso("Ingresa tu correo y contrase\u00f1a.");
      return;
    }
    if (modoAcceso === "registro" && clave.length < 6) {
      setAvisoAcceso("La contrase\u00f1a debe tener al menos 6 caracteres.");
      return;
    }
    setAvisoAcceso("");
    setCargandoAcceso(true);
    try {
      if (modoAcceso === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: correo.trim(),
          password: clave,
        });
        if (error) {
          setAvisoAcceso("Correo o contrase\u00f1a incorrectos.");
          return;
        }
        setVista("buscador");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: correo.trim(),
          password: clave,
        });
        if (error) {
          setAvisoAcceso(error.message || "No se pudo crear la cuenta.");
          return;
        }
        if (data.session) {
          setVista("buscador");
        } else {
          setAvisoAcceso("Cuenta creada. Revisa tu correo para confirmarla e inicia sesi\u00f3n.");
          setModoAcceso("login");
        }
      }
    } finally {
      setCargandoAcceso(false);
    }
  }

  if (vista === "cuenta") {
    return (
      <MiCuenta
        correo={usuarioCorreo}
        estadoPremium={estadoPremium}
        onVolver={() => setVista("buscador")}
        onVerPlanes={() => setVista("premium")}
        onAbrirLienzo={() => {
          setSala("lienzo");
          setVista("buscador");
        }}
        onCerrarSesion={async () => {
          await supabase.auth.signOut();
          setUsuarioCorreo(null);
          setVista("inicio");
          window.location.reload();
        }}
      />
    );
  }

  if (vista === "premium") {
    return (
      <PremiumPlanes
        volver={() => setVista("buscador")}
      />
    );
  }

  // -------- VISTA 1: PORTADA EDITORIAL --------
  if (vista === "inicio") {
    return (
      <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#152924] text-[#FAF8F4]">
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

        <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-6 py-10 md:py-14">
          <div className="grid w-full items-center gap-12 lg:grid-cols-12">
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
                enfermería. Consulta casos reales anonimizados, salas
                independientes de NANDA, NOC y NIC, y sus vínculos completos.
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
                    5 salas integradas:
                    <br />
                    <span className="text-[#E6B873]">
                      Planes · NANDA · NOC · NIC · Biblioteca
                    </span>
                  </p>
                </div>
              </div>
            </div>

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
                    {modoAcceso === "login" ? "Iniciar sesi\u00f3n" : "Crear cuenta"}
                  </h2>
                </div>
                <p className="mt-1.5 text-xs text-[#645C4E]">
                  Accede a tu espacio o explora las salas directamente.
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
                    className="w-full rounded-xl bg-[#1E433A] px-4 py-3 text-sm font-semibold text-[#FAF8F4] transition hover:bg-[#16332C]" disabled={cargandoAcceso}>
                    {cargandoAcceso
                      ? "Procesando..."
                      : modoAcceso === "login"
                      ? "Entrar a PAE Cl\u00ednico"
                      : "Crear mi cuenta"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setModoAcceso(modoAcceso === "login" ? "registro" : "login");
                      setAvisoAcceso("");
                    }}
                    className="w-full text-center text-xs font-medium text-[#1E433A] underline underline-offset-4 hover:text-[#152924]"
                  >
                    {modoAcceso === "login"
                      ? "\u00bfNo tienes cuenta? Crear cuenta"
                      : "\u00bfYa tienes cuenta? Iniciar sesi\u00f3n"}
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
                  Acceso protegido con Supabase. Tus datos est?n seguros.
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

  // -------- VISTA 2: SALAS Y BUSCADOR --------
  const SALAS: Array<{ id: SalaId; label: string; count: number }> = [
    { id: "planes", label: "Planes de cuidado", count: paes.length },
    { id: "nanda", label: "NANDA", count: nandaBiblioteca.length },
    { id: "noc", label: "NOC", count: nocCatalogo.length },
    { id: "nic", label: "NIC", count: nicCatalogo.length },
    { id: "biblioteca", label: "Biblioteca", count: nandaBiblioteca.length },
    { id: "lienzo", label: "Lienzo PAE", count: 1 },
  ];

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
                Salas NANDA · NOC · NIC y planes de cuidado
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <button
              type="button"
              onClick={() => setVista("premium")}
              className="rounded-full bg-[#D49A4A] px-4 py-2 text-xs font-bold text-[#152924] transition hover:bg-[#E6B873]"
            >
              ⭐ Premium
            </button>
            <span className="rounded-full border border-[#D8D0C1] bg-white px-3 py-1 text-[#4A4439]">
              {paes.length} {paes.length === 1 ? "caso" : "casos"}
            </span>
            <span className="rounded-full border border-[#9EC0B5] bg-[#E3EFEA] px-3 py-1 text-[#1E433A]">
              {nandaBiblioteca.length} NANDA · {nocCatalogo.length} NOC ·{" "}
              {nicCatalogo.length} NIC
            </span>
            {estadoPremium.esPremium ? (
              <span
                title={
                  estadoPremium.vence
                    ? `Vence: ${new Date(estadoPremium.vence).toLocaleDateString("es-PE")}`
                    : "Suscripci?n activa"
                }
                className="rounded-full border border-[#1E433A] bg-[#152924] px-3 py-1 text-xs font-semibold text-[#FAF8F4]"
              >
                ? Premium activo
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setVista("premium")}
                className="rounded-full border border-[#D8D0C1] bg-[#FAF8F4] px-3 py-1 text-xs font-medium text-[#645C4E] transition hover:border-[#1E433A] hover:text-[#152924]"
              >
                Plan gratuito
              </button>
            )}
            <button
              type="button"
              onClick={() => setVista("cuenta")}
              className="flex items-center gap-1.5 rounded-full border border-[#1E433A] bg-white px-3 py-1 text-xs font-semibold text-[#152924] transition hover:bg-[#EFEAE0]"
              title={usuarioCorreo ?? "Abrir opciones de cuenta"}
            >
              <span className="max-w-[140px] truncate">
                {usuarioCorreo ?? "Mi cuenta"}
              </span>
            </button>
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
        {/* Navegación por salas */}
        <nav
          aria-label="Salas de PAE Clínico"
          className="mb-6 flex flex-wrap gap-2 print:hidden"
        >
          {SALAS.map((tab) => {
            const activa = sala === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSala(tab.id);
                  setMostrarSugerencias(false);
                }}
                className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition ${
                  activa
                    ? "border-[#152924] bg-[#152924] text-[#FAF8F4] shadow-sm"
                    : "border-[#DDD5C7] bg-white text-[#3F392F] hover:border-[#1E433A]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    activa
                      ? "bg-[#D49A4A]/25 text-[#F2D19B]"
                      : "bg-[#F3EFE7] text-[#5C5549]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Buscador con autocompletado */}
        <section className="rounded-3xl border border-[#E5DFD3] bg-[#F3EFE7] p-6 shadow-sm md:p-7 print:hidden">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1E433A]">
              {sala === "planes" && "Sala · Planes de cuidado"}
              {sala === "nanda" && "Sala · Diagnósticos NANDA"}
              {sala === "noc" && "Sala · Resultados NOC"}
              {sala === "nic" && "Sala · Intervenciones NIC"}
              {sala === "biblioteca" && "Sala · Biblioteca NANDA – NOC – NIC"}
            </p>
            <h1 className="mt-1.5 font-serif text-2xl font-semibold leading-tight text-[#1C2421] md:text-3xl">
              {sala === "planes" &&
                "Consulta casos clínicos completos con valoración y cuidados"}
              {sala === "nanda" &&
                "Explora diagnósticos NANDA por código, dominio y clase"}
              {sala === "noc" &&
                "Consulta resultados NOC, indicadores y escalas de evaluación"}
              {sala === "nic" &&
                "Revisa intervenciones NIC y sus actividades propias"}
              {sala === "biblioteca" &&
                "Biblioteca general: cada NANDA con sus NOC, NIC y actividades"}
              {sala === "lienzo" &&
                "Arma tu propio PAE y c\u00f3pialo como tabla a Word"}
            </h1>
          </div>

          <div className="mt-5 flex flex-col gap-3 md:flex-row">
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
                onFocus={() => setMostrarSugerencias(true)}
                onBlur={() =>
                  setTimeout(() => setMostrarSugerencias(false), 150)
                }
                onChange={(e) => {
                  setConsulta(e.target.value);
                  setMostrarSugerencias(true);
                }}
                placeholder="Escribe un código o término: 00030, 0402, 3350, ACV, infección..."
                aria-label="Buscar en PAE Clínico"
                className="w-full rounded-2xl border border-[#D7CFC0] bg-white py-3.5 pl-12 pr-4 text-sm text-[#1C2421] placeholder:text-[#8A8172] focus:border-[#1E433A] focus:outline-none focus:ring-2 focus:ring-[#1E433A]/20"
              />

              {/* Lista desplegable de coincidencias clicables */}
              {mostrarSugerencias && queryNormalizada && (
                <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-80 overflow-y-auto rounded-2xl border border-[#D7CFC0] bg-white p-2 shadow-xl shadow-black/10">
                  {sugerencias.length === 0 ? (
                    <p className="px-3 py-2.5 text-xs text-[#6B6254]">
                      No se encontraron coincidencias para &ldquo;{consulta}
                      &rdquo;.
                    </p>
                  ) : (
                    <>
                      <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7D7465]">
                        Coincidencias ({sugerencias.length}) — haz clic para
                        abrir
                      </p>
                      <ul className="space-y-1">
                        {sugerencias.map((item) => (
                          <li key={`${item.tipo}-${item.codigo}`}>
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => seleccionarSugerencia(item)}
                              className="flex w-full items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[#F3EFE7]"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${estiloBadgeTipo(item.tipo)}`}
                                  >
                                    {item.tipo === "PAE" ? item.codigo : `${item.tipo} ${item.codigo}`}
                                  </span>
                                  <span className="truncate text-sm font-medium text-[#1C2421]">
                                    {item.titulo}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[11px] text-[#6B6254]">
                                  {item.subtitulo}
                                </p>
                              </div>
                              <span className="shrink-0 text-[11px] font-medium text-[#1E433A]">
                                Abrir →
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
            </div>

            {sala === "planes" && (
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
            )}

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

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#6B6254]">
              Búsquedas rápidas:
            </span>
            {CHIPS_EJEMPLO.map((chip) => {
              const activo = normalizar(consulta) === normalizar(chip);
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setConsulta(chip);
                    setMostrarSugerencias(true);
                  }}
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

        {/* ======== SALA 1: PLANES DE CUIDADO ======== */}
        {sala === "planes" && (
          <>
            {!paeActivo ? (
              <section className="mt-8 rounded-3xl border border-dashed border-[#D3CBB9] bg-white p-10 text-center">
                <h2 className="font-serif text-xl font-semibold text-[#1C2421]">
                  Sin resultados para &ldquo;{consulta}&rdquo;
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#645C4E]">
                  Actualmente hay {paes.length}{" "}
                  {paes.length === 1 ? "caso cargado" : "casos cargados"}.
                  Prueba con otro término o limpia los filtros.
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
                <aside className="space-y-3 lg:col-span-4 print:hidden">
                  <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#645C4E]">
                    Casos clínicos ({resultados.length})
                  </h2>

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
                </aside>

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
                        Imprimir / PDF
                      </button>
                    </div>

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
                        </section>
                      );
                    })}
                  </div>
                </article>
              </div>
            )}
          </>
        )}

        {/* ======== SALA 2: DIAGNÓSTICOS NANDA ======== */}
        {sala === "nanda" && (
          <section className="mt-8">
            <div className="mb-4 flex items-center justify-between px-1">
              <h2 className="font-serif text-xl font-semibold text-[#1C2421]">
                Diagnósticos NANDA ({nandasFiltrados.length})
              </h2>
            </div>

            {nandasFiltrados.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D3CBB9] bg-white p-10 text-center text-sm text-[#645C4E]">
                No hay diagnósticos NANDA que coincidan con &ldquo;{consulta}
                &rdquo;.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {nandasFiltrados.map((dx) => (
                  <article
                    key={dx.codigo}
                    className="flex flex-col justify-between rounded-2xl border border-[#E5DFD3] bg-white p-5 transition hover:border-[#1E433A]/60"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-lg bg-[#1E433A] px-2.5 py-1 font-mono text-xs font-semibold text-white">
                          NANDA {dx.codigo}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${estiloPrioridad(dx.prioridad)}`}
                        >
                          {dx.prioridad}
                        </span>
                      </div>

                      <h3 className="mt-3 font-serif text-lg font-semibold text-[#1C2421]">
                        {dx.etiqueta}
                      </h3>
                      <p className="mt-1 text-xs text-[#6B6254]">
                        Dominio: {dx.dominio} · Clase: {dx.clase}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                        <span className="rounded-md bg-[#F4F8F6] px-2 py-1 font-medium text-[#1E433A]">
                          {dx.noc.length} NOC
                        </span>
                        <span className="rounded-md bg-[#FCF8EF] px-2 py-1 font-medium text-[#8C580E]">
                          {dx.nic.length} NIC
                        </span>
                        {dx.casos.map((c) => (
                          <span
                            key={c.id}
                            className="rounded-md bg-[#F3EFE7] px-2 py-1 font-mono text-[#4D473C]"
                          >
                            {c.id}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => abrirEnSala("biblioteca", dx.codigo)}
                      className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-xl border border-[#1E433A]/25 bg-[#F4F8F6] px-3.5 py-2 text-xs font-semibold text-[#1E433A] transition hover:bg-[#1E433A] hover:text-white"
                    >
                      Ver NOC, NIC y actividades →
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ======== SALA 3: RESULTADOS NOC ======== */}
        {sala === "noc" && (
          <section className="mt-8">
            <h2 className="mb-4 px-1 font-serif text-xl font-semibold text-[#1C2421]">
              Resultados NOC ({nocsFiltrados.length})
            </h2>

            {nocsFiltrados.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D3CBB9] bg-white p-10 text-center text-sm text-[#645C4E]">
                No hay resultados NOC que coincidan con &ldquo;{consulta}
                &rdquo;.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {nocsFiltrados.map((n) => (
                  <article
                    key={n.codigo}
                    className="rounded-2xl border border-[#DCE6E2] bg-white p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#DCE6E2] px-2.5 py-1 font-mono text-xs font-semibold text-[#1E433A]">
                        NOC {n.codigo}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {n.casos.map((c) => (
                          <span
                            key={c.id}
                            className="rounded-md bg-[#F3EFE7] px-2 py-0.5 font-mono text-[10px] font-medium text-[#5C5549]"
                          >
                            {c.id}
                          </span>
                        ))}
                      </div>
                    </div>

                    <h3 className="mt-3 font-serif text-lg font-semibold text-[#1C2421]">
                      {n.resultado}
                    </h3>

                    {(n.dominio || n.clase) && (
                      <p className="mt-1 text-xs text-[#5E6864]">
                        {n.dominio && `Dominio: ${n.dominio}`}
                        {n.dominio && n.clase && " · "}
                        {n.clase && `Clase: ${n.clase}`}
                      </p>
                    )}

                    {n.indicadores.length > 0 && (
                      <div className="mt-3 rounded-xl bg-[#F4F8F6] p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#1E433A]">
                          Indicadores
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#3C4541]">
                          {n.indicadores.map((ind) => (
                            <li key={ind}>{ind}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {n.escala && (
                      <p className="mt-2.5 text-xs text-[#5E6864]">
                        <span className="font-semibold text-[#1E433A]">
                          Escala:
                        </span>{" "}
                        {n.escala}
                      </p>
                    )}

                    <div className="mt-3 border-t border-[#EBE5DA] pt-3">
                      <p className="mb-1.5 text-[11px] font-medium text-[#6B6254]">
                        Vinculado a NANDA:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {n.nandas.map((dx) => (
                          <button
                            key={dx.codigo}
                            type="button"
                            onClick={() => abrirEnSala("biblioteca", dx.codigo)}
                            className="rounded-lg border border-[#D8D0C1] bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-medium text-[#1E433A] transition hover:border-[#1E433A]"
                          >
                            {dx.codigo} — {dx.etiqueta}
                          </button>
                        ))}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ======== SALA 4: INTERVENCIONES NIC ======== */}
        {sala === "nic" && (
          <section className="mt-8">
            <h2 className="mb-4 px-1 font-serif text-xl font-semibold text-[#1C2421]">
              Intervenciones NIC y actividades ({nicsFiltrados.length})
            </h2>

            {nicsFiltrados.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D3CBB9] bg-white p-10 text-center text-sm text-[#645C4E]">
                No hay intervenciones NIC que coincidan con &ldquo;{consulta}
                &rdquo;.
              </div>
            ) : (
              <div className="space-y-4">
                {nicsFiltrados.map((n) => (
                  <article
                    key={n.codigo}
                    className="rounded-2xl border border-[#E8DEC9] bg-white p-5 md:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#FEF3C7] px-2.5 py-1 font-mono text-xs font-semibold text-[#8C580E]">
                        NIC {n.codigo}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {n.casos.map((c) => (
                          <span
                            key={c.id}
                            className="rounded-md bg-[#F3EFE7] px-2 py-0.5 font-mono text-[10px] font-medium text-[#5C5549]"
                          >
                            {c.id}
                          </span>
                        ))}
                      </div>
                    </div>

                    <h3 className="mt-3 font-serif text-xl font-semibold text-[#1C2421]">
                      {n.intervencion}
                    </h3>

                    {(n.dominio || n.clase) && (
                      <p className="mt-1 text-xs text-[#73695A]">
                        {n.dominio && `Dominio: ${n.dominio}`}
                        {n.dominio && n.clase && " · "}
                        {n.clase && `Clase: ${n.clase}`}
                      </p>
                    )}

                    {n.actividades.length > 0 && (
                      <div className="mt-4 rounded-xl bg-[#FCF8EF] p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C580E]">
                          Actividades propias ({n.actividades.length})
                        </p>
                        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#463F34]">
                          {n.actividades.map((act) => (
                            <li key={act} className="flex gap-2">
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B45309]"
                              />
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-2">
                      <span className="text-[11px] font-medium text-[#6B6254]">
                        Se usa en NANDA:
                      </span>
                      {n.nandas.map((dx) => (
                        <button
                          key={dx.codigo}
                          type="button"
                          onClick={() => abrirEnSala("biblioteca", dx.codigo)}
                          className="rounded-lg border border-[#D8D0C1] bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-medium text-[#1E433A] transition hover:border-[#1E433A]"
                        >
                          {dx.codigo} — {dx.etiqueta}
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ======== SALA 6: LIENZO PAE ======== */}
        {sala === "lienzo" && (
          <div className="mt-8">
            <LienzoPae
              nandaCatalogo={nandaBiblioteca}
              nocCatalogo={nocCatalogo}
              nicCatalogo={nicCatalogo}
            />
          </div>
        )}

        {/* ======== SALA 5: BIBLIOTECA GENERAL (NANDA -> NOC -> NIC -> ACTIVIDADES) ======== */}
        {sala === "biblioteca" && (
          <section className="mt-8 space-y-4">
            <h2 className="px-1 font-serif text-xl font-semibold text-[#1C2421]">
              Biblioteca general NANDA · NOC · NIC ({nandasFiltrados.length})
            </h2>

            {nandasFiltrados.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D3CBB9] bg-white p-10 text-center text-sm text-[#645C4E]">
                No hay registros en la biblioteca para &ldquo;{consulta}&rdquo;.
              </div>
            ) : (
              nandasFiltrados.map((dx) => (
                <article
                  key={dx.codigo}
                  className="rounded-2xl border border-[#E5DFD3] bg-white p-5 shadow-sm md:p-6"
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
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {dx.casos.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSala("planes");
                            setPaeActivoId(c.id);
                          }}
                          className="rounded-md border border-[#D8D0C1] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[11px] font-medium text-[#1E433A] transition hover:border-[#1E433A]"
                        >
                          Ver en {c.id}
                        </button>
                      ))}
                    </div>
                  </div>

                  <h3 className="mt-3 font-serif text-xl font-semibold text-[#1C2421]">
                    {dx.etiqueta}
                  </h3>
                  <p className="mt-1 text-xs text-[#6B6254]">
                    Dominio: {dx.dominio} · Clase: {dx.clase}
                  </p>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-[#DCE6E2] bg-[#F4F8F6] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1E433A]">
                        Resultados NOC relacionados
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
                        Intervenciones NIC y actividades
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
                </article>
              ))
            )}
          </section>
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