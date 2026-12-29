"use client";

import { FormEvent, useEffect, useState } from "react";
import { crearSupabaseBrowser } from "../lib/supabase-ssr-browser";

interface EstadoPremiumInfo {
  esPremium: boolean;
  plan: string | null;
  vence: string | null;
}

interface MiCuentaProps {
  correo: string | null;
  estadoPremium: EstadoPremiumInfo;
  onVolver: () => void;
  onVerPlanes: () => void;
  onAbrirLienzo: () => void;
  onCerrarSesion: () => Promise<void>;
}

const LIENZO_KEY = "pae-clinico-lienzo-v1";

export default function MiCuenta({
  correo,
  estadoPremium,
  onVolver,
  onVerPlanes,
  onAbrirLienzo,
  onCerrarSesion,
}: MiCuentaProps) {
  const supabase = crearSupabaseBrowser();

  const [nombre, setNombre] = useState("");
  const [guardandoNombre, setGuardandoNombre] = useState(false);
  const [avisoNombre, setAvisoNombre] = useState("");

  const [nuevaClave, setNuevaClave] = useState("");
  const [confirmarClave, setConfirmarClave] = useState("");
  const [guardandoClave, setGuardandoClave] = useState(false);
  const [avisoClave, setAvisoClave] = useState("");

  const [filasLienzo, setFilasLienzo] = useState(0);
  const [avisoDatos, setAvisoDatos] = useState("");

  useEffect(() => {
    async function cargarPerfil() {
      const { data } = await supabase.auth.getUser();
      const metaNombre = data.user?.user_metadata?.full_name;
      if (typeof metaNombre === "string") {
        setNombre(metaNombre);
      }
    }
    if (correo) {
      cargarPerfil();
    }

    try {
      const raw = localStorage.getItem(LIENZO_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setFilasLienzo(parsed.length);
        }
      }
    } catch {
      setFilasLienzo(0);
    }
  }, [correo, supabase]);

  async function guardarNombre(e: FormEvent) {
    e.preventDefault();
    setAvisoNombre("");
    if (!nombre.trim()) {
      setAvisoNombre("Escribe un nombre válido.");
      return;
    }
    setGuardandoNombre(true);
    const { error } = await supabase.auth.updateUser({
      data: { full_name: nombre.trim() },
    });
    setGuardandoNombre(false);
    setAvisoNombre(
      error ? `Error: ${error.message}` : "Nombre actualizado correctamente."
    );
  }

  async function guardarClave(e: FormEvent) {
    e.preventDefault();
    setAvisoClave("");
    if (nuevaClave.length < 6) {
      setAvisoClave("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (nuevaClave !== confirmarClave) {
      setAvisoClave("Las contraseñas no coinciden.");
      return;
    }
    setGuardandoClave(true);
    const { error } = await supabase.auth.updateUser({
      password: nuevaClave,
    });
    setGuardandoClave(false);
    if (error) {
      setAvisoClave(`Error: ${error.message}`);
    } else {
      setNuevaClave("");
      setConfirmarClave("");
      setAvisoClave("Contraseña actualizada correctamente.");
    }
  }

  function borrarLienzoLocal() {
    localStorage.removeItem(LIENZO_KEY);
    setFilasLienzo(0);
    setAvisoDatos("Borrador del Lienzo PAE eliminado de este navegador.");
  }

  return (
    <main className="min-h-screen bg-[#FAF8F4] text-[#1C2421]">
      <header className="border-b border-[#E5DFD3] bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-[#152924]">
              Mi cuenta
            </h1>
            <p className="text-xs text-[#645C4E]">
              {correo ?? "Sesión de visitante (sin cuenta)"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onVolver}
              className="rounded-full border border-[#D8D0C1] bg-white px-4 py-1.5 text-xs font-medium text-[#4A4439] transition hover:border-[#1E433A]"
            >
              ← Volver al buscador
            </button>
            {correo && (
              <button
                type="button"
                onClick={onCerrarSesion}
                className="rounded-full border border-[#E5C5BD] bg-[#FCECE8] px-4 py-1.5 text-xs font-semibold text-[#8C3B2B] transition hover:bg-[#F8DAD2]"
              >
                Cerrar sesión
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-5 px-4 py-8 md:grid-cols-2">
        {/* Perfil */}
        <section className="rounded-2xl border border-[#DDD5C7] bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-[#152924]">
            Perfil de usuario
          </h2>
          <p className="mt-1 text-xs text-[#645C4E]">
            Correo registrado: <strong>{correo ?? "No has iniciado sesión"}</strong>
          </p>

          <form onSubmit={guardarNombre} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#4A4439]">
                Nombre para mostrar
              </label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                disabled={!correo}
                placeholder="Ej. Ana Torres"
                className="w-full rounded-xl border border-[#D8D0C1] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1C2421] focus:border-[#1E433A] focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              disabled={!correo || guardandoNombre}
              className="rounded-xl bg-[#1E433A] px-4 py-2 text-xs font-semibold text-[#FAF8F4] transition hover:bg-[#152924] disabled:opacity-50"
            >
              {guardandoNombre ? "Guardando..." : "Guardar nombre"}
            </button>
            {avisoNombre && (
              <p className="text-xs text-[#1E433A]">{avisoNombre}</p>
            )}
          </form>
        </section>

        {/* Plan */}
        <section className="rounded-2xl border border-[#DDD5C7] bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-[#152924]">
            Mi plan
          </h2>
          <div className="mt-3 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] p-4">
            <p className="text-sm font-semibold text-[#152924]">
              {estadoPremium.esPremium ? "★ Premium activo" : "Plan gratuito"}
            </p>
            <p className="mt-1 text-xs text-[#645C4E]">
              {estadoPremium.esPremium
                ? `Plan: ${estadoPremium.plan ?? "Premium"}${
                    estadoPremium.vence
                      ? ` · Vence el ${new Date(
                          estadoPremium.vence
                        ).toLocaleDateString("es-PE")}`
                      : ""
                  }`
                : "Acceso a PAE-001, PAE-002 y PAE-003 completos. Los otros 27 casos requieren Premium."}
            </p>
          </div>
          <button
            type="button"
            onClick={onVerPlanes}
            className="mt-4 rounded-xl bg-[#152924] px-4 py-2 text-xs font-semibold text-[#FAF8F4] transition hover:bg-[#1E433A]"
          >
            {estadoPremium.esPremium ? "Ver detalles de planes" : "Mejorar a Premium"}
          </button>
        </section>

        {/* Contraseña */}
        <section className="rounded-2xl border border-[#DDD5C7] bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-[#152924]">
            Cambiar contraseña
          </h2>
          <form onSubmit={guardarClave} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#4A4439]">
                Nueva contraseña
              </label>
              <input
                type="password"
                value={nuevaClave}
                onChange={(e) => setNuevaClave(e.target.value)}
                disabled={!correo}
                placeholder="Mínimo 6 caracteres"
                className="w-full rounded-xl border border-[#D8D0C1] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1C2421] focus:border-[#1E433A] focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#4A4439]">
                Confirmar contraseña
              </label>
              <input
                type="password"
                value={confirmarClave}
                onChange={(e) => setConfirmarClave(e.target.value)}
                disabled={!correo}
                placeholder="Repite la contraseña"
                className="w-full rounded-xl border border-[#D8D0C1] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1C2421] focus:border-[#1E433A] focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              disabled={!correo || guardandoClave}
              className="rounded-xl bg-[#1E433A] px-4 py-2 text-xs font-semibold text-[#FAF8F4] transition hover:bg-[#152924] disabled:opacity-50"
            >
              {guardandoClave ? "Actualizando..." : "Actualizar contraseña"}
            </button>
            {avisoClave && (
              <p className="text-xs text-[#1E433A]">{avisoClave}</p>
            )}
          </form>
        </section>

        {/* Información guardada */}
        <section className="rounded-2xl border border-[#DDD5C7] bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-[#152924]">
            Mis datos guardados
          </h2>
          <p className="mt-1 text-xs text-[#645C4E]">
            Actualmente tienes <strong>{filasLienzo}</strong>{" "}
            {filasLienzo === 1 ? "fila guardada" : "filas guardadas"} en el Lienzo PAE de este navegador.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onAbrirLienzo}
              className="rounded-xl bg-[#1E433A] px-4 py-2 text-xs font-semibold text-[#FAF8F4] transition hover:bg-[#152924]"
            >
              Ir al Lienzo PAE
            </button>
            <button
              type="button"
              onClick={borrarLienzoLocal}
              disabled={filasLienzo === 0}
              className="rounded-xl border border-[#E5C5BD] bg-white px-4 py-2 text-xs font-medium text-[#8C3B2B] transition hover:bg-[#FCECE8] disabled:opacity-50"
            >
              Borrar borrador local
            </button>
          </div>
          {avisoDatos && (
            <p className="mt-2 text-xs text-[#645C4E]">{avisoDatos}</p>
          )}
        </section>
      </div>
    </main>
  );
}
