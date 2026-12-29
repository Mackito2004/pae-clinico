import "server-only";

import { supabaseServer } from "./supabase-server";

export interface PaeCatalogo {
  id: string;
  titulo: string;
  patologia: string;
  area: string;
  resumen: string;
  nivel_acceso: "free" | "premium";
}

export async function obtenerCatalogoPae(): Promise<PaeCatalogo[]> {
  const { data, error } = await supabaseServer
    .from("paes_catalogo")
    .select(
      "id, titulo, patologia, area, resumen, nivel_acceso"
    )
    .order("id", { ascending: true });

  if (error) {
    console.error(
      "Error al consultar el catálogo público:",
      error.message
    );

    throw new Error(
      "No se pudo cargar el catálogo de PAE Clínico."
    );
  }

  return (data ?? []) as PaeCatalogo[];
}