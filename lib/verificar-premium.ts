import "server-only";

import { obtenerSupabaseAdmin } from "./supabase-admin";

export interface EstadoPremium {
  esPremium: boolean;
  plan: string | null;
  vence: string | null;
}

export async function verificarPremium(
  usuarioVerificadoId: string
): Promise<EstadoPremium> {

  const accesoGratuito: EstadoPremium = {
    esPremium: false,
    plan: null,
    vence: null,
  };

  if (!usuarioVerificadoId) {
    return accesoGratuito;
  }

  const supabase = obtenerSupabaseAdmin();

  const ahora = new Date().toISOString();

  const { data, error } = await supabase
    .from("subscriptions")
    .select("plan_id, status, starts_at, expires_at")
    .eq("user_id", usuarioVerificadoId)
    .eq("status", "active")
    .lte("starts_at", ahora)
    .gt("expires_at", ahora)
    .order("expires_at", { ascending: false })
    .limit(1);

  if (error) {
    console.error(
      "Error al verificar la suscripción Premium:",
      error.message
    );

    return accesoGratuito;
  }

  if (!data || data.length === 0) {
    return accesoGratuito;
  }

  const suscripcion = data[0];

  return {
    esPremium: true,
    plan: suscripcion.plan_id,
    vence: suscripcion.expires_at,
  };
}